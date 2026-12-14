import { describe, expect, it, vi } from 'vitest';
import { FatalAdapterError, type AdapterSink } from '@selaras/chat-core';
import { safeImageUrl } from '@selaras/shared';
import {
  createYouTubeAdapter, normalizeTwitch, normalizeYouTube, parseTwitchLogin, parseVideoId,
  pollDeviceToken, TwitchHub, TwitchTokenStore, type SocketLike,
} from '../src';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const tokens = { accessToken: 'a1', refreshToken: 'r1', userId: '1', login: 'me' };
const sink = () => ({ connected: vi.fn(), message: vi.fn(), failed: vi.fn() }) satisfies AdapterSink;
const flush = () => new Promise((r) => setTimeout(r, 5));

describe('parser', () => {
  it('video id', () => {
    for (const s of ['dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ', 'youtube.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/live/dQw4w9WgXcQ?si=1'])
      expect(parseVideoId(s)).toBe('dQw4w9WgXcQ');
    expect(() => parseVideoId('https://evil.example/watch?v=dQw4w9WgXcQ')).toThrow(FatalAdapterError);
  });
  it('login twitch', () => {
    expect(parseTwitchLogin('https://www.twitch.tv/Some_One?x=1')).toBe('some_one');
    expect(() => parseTwitchLogin('a b')).toThrow(FatalAdapterError);
  });
  it('URL gambar di luar allowlist ditolak', () => {
    expect(safeImageUrl('https://evil.example/a.png')).toBeUndefined();
    expect(safeImageUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeImageUrl('https://yt3.ggpht.com/a')).toBeDefined();
  });
  it('pesan twitch dengan emote', () => {
    const d = normalizeTwitch('channel.chat.message', {
      message_id: 'm', broadcaster_user_id: '2', chatter_user_id: '3', chatter_user_name: 'Budi',
      badges: [{ set_id: 'moderator', id: '1' }],
      message: { text: 'hai Kappa', fragments: [{ type: 'text', text: 'hai ' }, { type: 'emote', text: 'Kappa', emote: { id: '25' } }] },
    }, '2026-01-01T00:00:00Z')!;
    expect(d.content.parts[1]).toMatchObject({ type: 'emote', text: 'Kappa' });
    expect(d.author.badges).toEqual(['moderator']);
  });
  it('super chat dan tombstone youtube', () => {
    const d = normalizeYouTube({ id: 'x', snippet: { type: 'superChatEvent', superChatDetails: { amountDisplayString: 'Rp20.000', currency: 'IDR', userComment: 'semangat' } } }, 'v')!;
    expect(d).toMatchObject({ kind: 'superchat', amount: { display: 'Rp20.000' }, content: { text: 'semangat' } });
    expect(normalizeYouTube({ id: 'y', snippet: { type: 'tombstone' } }, 'v')).toBeNull();
  });
});

describe('twitch auth', () => {
  it('device flow menunggu authorization_pending', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(json({ message: 'authorization_pending' }, 400))
      .mockResolvedValueOnce(json({ access_token: 'a', refresh_token: 'r' }))
      .mockResolvedValueOnce(json({ user_id: '9', login: 'arya' }));
    const t = await pollDeviceToken('cid', { deviceCode: 'd', userCode: 'u', verificationUri: '', interval: 5, expiresIn: 30 }, fetchFn, async () => {});
    expect(t).toEqual({ accessToken: 'a', refreshToken: 'r', userId: '9', login: 'arya' });
  });
  it('refresh hanya sekali walau dipanggil bersamaan', async () => {
    const fetchFn = vi.fn(async () => json({ access_token: 'a2', refresh_token: 'r2' }));
    const persist = vi.fn();
    const store = new TwitchTokenStore('cid', tokens, persist, fetchFn);
    await Promise.all([store.refresh(), store.refresh()]);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    expect(persist).toHaveBeenCalledWith(expect.objectContaining({ refreshToken: 'r2' }));
  });
});

describe('TwitchHub (server tiruan)', () => {
  function setup() {
    const sockets: Array<SocketLike & { closed: boolean; url: string }> = [];
    const calls: string[] = [];
    const fetchFn = vi.fn(async (url: any, init?: RequestInit) => {
      calls.push(`${init?.method ?? 'GET'} ${String(url)}`);
      if (String(url).includes('/users')) {
        const login = new URL(String(url)).searchParams.get('login');
        return json({ data: [{ id: `id-${login}`, display_name: login }] });
      }
      return json({ data: [{ id: `sub${calls.length}` }] }, 202);
    });
    const hub = new TwitchHub(new TwitchTokenStore('cid', tokens, () => {}, fetchFn as typeof fetch), (url) => {
      const s = { url, closed: false, onmessage: null, onclose: null, onerror: null, close() { this.closed = true; } } as (typeof sockets)[number];
      sockets.push(s);
      return s;
    });
    const send = (i: number, type: string, payload: unknown) =>
      sockets[i]!.onmessage?.({ data: JSON.stringify({ metadata: { message_type: type, message_timestamp: '2026-01-01T00:00:00Z' }, payload }) });
    const welcome = (i: number) => send(i, 'session_welcome', { session: { id: `s${i}`, keepalive_timeout_seconds: 10 } });
    const chat = (i: number, channel: string) =>
      send(i, 'notification', { subscription: { type: 'channel.chat.message' }, event: { message_id: 'm', broadcaster_user_id: `id-${channel}`, message: { text: 'x', fragments: [] } } });
    return { hub, sockets, calls, welcome, chat, send };
  }

  it('dua sesi berbagi satu socket dan pesan dirutekan per channel', async () => {
    const { hub, sockets, welcome, chat } = setup();
    const [a, b] = [sink(), sink()];
    const ca = hub.open({ id: 'a', platform: 'twitch', target: 'aaa' }, a);
    const cb = hub.open({ id: 'b', platform: 'twitch', target: 'bbb' }, b);
    await flush(); welcome(0); await flush();
    expect(sockets).toHaveLength(1);
    expect(a.connected).toHaveBeenCalled();
    expect(b.connected).toHaveBeenCalled();
    chat(0, 'bbb');
    expect(a.message).not.toHaveBeenCalled();
    expect(b.message).toHaveBeenCalledTimes(1);
    ca.stop();
    expect(sockets[0]!.closed).toBe(false);
    cb.stop();
    expect(sockets[0]!.closed).toBe(true);
  });

  it('session_reconnect memindahkan koneksi tanpa subscribe ulang', async () => {
    const { hub, sockets, calls, welcome, send, chat } = setup();
    const a = sink();
    const c = hub.open({ id: 'a', platform: 'twitch', target: 'aaa' }, a);
    await flush(); welcome(0); await flush();
    const before = calls.length;
    send(0, 'session_reconnect', { session: { reconnect_url: 'wss://baru' } });
    expect(sockets[1]!.url).toBe('wss://baru');
    expect(sockets[0]!.closed).toBe(false);
    welcome(1);
    expect(sockets[0]!.closed).toBe(true);
    chat(1, 'aaa');
    expect(a.message).toHaveBeenCalled();
    expect(calls).toHaveLength(before);
    c.stop();
  });

  it('socket tertutup dilaporkan sebagai kegagalan', async () => {
    const { hub, sockets, welcome } = setup();
    const a = sink();
    hub.open({ id: 'a', platform: 'twitch', target: 'aaa' }, a);
    await flush(); welcome(0); await flush();
    sockets[0]!.onclose!({ code: 4006 });
    expect(a.failed).toHaveBeenCalled();
  });
});

describe('YouTube (server tiruan)', () => {
  const video = json.bind(null, { items: [{ snippet: { title: 'Live' }, liveStreamingDetails: { activeLiveChatId: 'chat' } }] });
  const open = (fetchFn: typeof fetch) => {
    const s = sink();
    const c = createYouTubeAdapter({ getApiKey: () => 'k', getMinPollMs: () => 10_000, fetchFn }).open({ id: 'y', platform: 'youtube', target: 'dQw4w9WgXcQ' }, s);
    return { s, c };
  };
  it('membaca pesan; API key tidak masuk URL', async () => {
    const fetchFn = vi.fn()
      .mockResolvedValueOnce(video())
      .mockResolvedValueOnce(json({ items: [{ id: '1', snippet: { type: 'textMessageEvent', textMessageDetails: { messageText: 'halo' } } }], pollingIntervalMillis: 5000 }));
    const { s, c } = open(fetchFn);
    await flush();
    expect(s.connected).toHaveBeenCalledWith('Live');
    expect(s.message).toHaveBeenCalledTimes(1);
    expect(String(fetchFn.mock.calls[0]![0])).not.toContain('key=');
    c.stop();
  });
  it('kuota habis = fatal', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(json({ error: { errors: [{ reason: 'quotaExceeded' }] } }, 403));
    const { s } = open(fetchFn);
    await flush();
    expect(s.failed.mock.calls[0]![0]).toBeInstanceOf(FatalAdapterError);
  });
});
