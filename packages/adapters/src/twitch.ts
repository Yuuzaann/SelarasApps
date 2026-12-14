import { FatalAdapterError, RetryableError, type AdapterSink, type PlatformAdapter } from '@selaras/chat-core';
import type { MessageDraft, MessageKind, MessagePart, SessionConfig } from '@selaras/shared';
import type { TwitchTokenStore } from './twitch-auth';

const WS_URL = 'wss://eventsub.wss.twitch.tv/ws';

export interface SocketLike {
  close(code?: number): void;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: ((event: { code: number }) => void) | null;
  onerror: ((event: unknown) => void) | null;
}
export type SocketFactory = (url: string) => SocketLike;

interface Listener {
  broadcasterId: string;
  sink: AdapterSink;
  title: string;
}

export function parseTwitchLogin(target: string): string {
  const login = target.trim().replace(/^(https?:\/\/)?(www\.|m\.)?twitch\.tv\//i, '').replace(/^[@#]/, '').split(/[/?]/)[0]!.toLowerCase();
  if (!/^[a-z0-9_]{1,25}$/.test(login)) throw new FatalAdapterError('Nama channel Twitch tidak valid');
  return login;
}

export function normalizeTwitch(type: string, event: any, messageTime: string): MessageDraft | null {
  const isNotice = type === 'channel.chat.notification';
  if (!isNotice && type !== 'channel.chat.message') return null;
  const parts: MessagePart[] = (event.message?.fragments ?? []).map((f: any): MessagePart =>
    f.type === 'emote' && f.emote?.id
      ? { type: 'emote', text: f.text, imageUrl: `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(f.emote.id)}/default/dark/1.0` }
      : { type: 'text', text: f.text },
  );
  let text: string = event.message?.text ?? '';
  let kind: MessageKind = event.cheer ? 'gift' : 'text';
  if (isNotice) {
    const notice = String(event.notice_type ?? '');
    kind = notice.includes('raid') ? 'raid' : /sub|gift|prime|pay_it_forward/.test(notice) ? 'subscription' : 'system';
    const system = String(event.system_message ?? '');
    text = [system, text].filter(Boolean).join(' · ');
    if (system) parts.unshift({ type: 'text', text: parts.length ? `${system} · ` : system });
  }
  return {
    platformMessageId: event.message_id,
    channelId: event.broadcaster_user_id,
    timestamp: messageTime,
    author: {
      id: event.chatter_user_id ?? 'anonymous',
      displayName: event.chatter_user_name ?? 'Anonim',
      badges: (event.badges ?? []).slice(0, 12).map((b: any) => String(b.set_id)),
    },
    content: { text, parts },
    kind,
    amount: event.cheer ? { display: `${event.cheer.bits} bits` } : undefined,
  };
}

/**
 * Satu WebSocket EventSub dipakai bersama semua sesi Twitch, karena Twitch
 * membatasi 3 koneksi per user token (hingga 300 subscription per koneksi).
 */
export class TwitchHub {
  private socket: SocketLike | undefined;
  private sessionId: string | undefined;
  private listeners = new Set<Listener>();
  private subscriptions = new Map<string, Promise<string[]>>();
  private welcomeWaiters: Array<() => void> = [];
  private keepaliveMs = 15_000;
  private watchdog: ReturnType<typeof setTimeout> | undefined;

  constructor(
    private readonly auth: TwitchTokenStore,
    private readonly createSocket: SocketFactory = (url) => new WebSocket(url) as unknown as SocketLike,
  ) {}

  open(session: SessionConfig, sink: AdapterSink) {
    let stopped = false;
    let listener: Listener | undefined;
    const run = async () => {
      const login = parseTwitchLogin(session.target);
      const res = await this.auth.api(`/users?login=${login}`);
      if (!res.ok) throw new RetryableError(`Twitch users API ${res.status}`);
      const user = ((await res.json()) as any).data?.[0];
      if (!user) throw new FatalAdapterError(`Channel "${login}" tidak ditemukan`);
      if (stopped) return;
      listener = { broadcasterId: user.id, sink, title: user.display_name };
      this.listeners.add(listener);
      await this.ensureSocket();
      if (stopped || !this.listeners.has(listener)) return;
      await this.subscribe(user.id);
      if (!stopped && this.listeners.has(listener)) sink.connected(user.display_name);
    };
    run().catch((error) => {
      if (!stopped) sink.failed(error);
    });
    return {
      stop: () => {
        stopped = true;
        if (listener) this.release(listener);
      },
    };
  }

  private release(listener: Listener): void {
    if (!this.listeners.delete(listener)) return;
    const id = listener.broadcasterId;
    if (![...this.listeners].some((l) => l.broadcasterId === id)) {
      const pending = this.subscriptions.get(id);
      this.subscriptions.delete(id);
      pending
        ?.then((ids) => Promise.all(ids.map((sub) => this.auth.api(`/eventsub/subscriptions?id=${sub}`, { method: 'DELETE' }))))
        .catch(() => {});
    }
    if (this.listeners.size === 0) this.shutdown();
  }

  private shutdown(): void {
    clearTimeout(this.watchdog);
    if (this.socket) {
      this.socket.onclose = null;
      this.socket.onmessage = null;
      this.socket.close(1000);
    }
    this.socket = undefined;
    this.sessionId = undefined;
    this.subscriptions.clear();
    this.welcomeWaiters = [];
  }

  private fail(error: unknown): void {
    const listeners = [...this.listeners];
    this.listeners.clear();
    this.shutdown();
    for (const l of listeners) l.sink.failed(error);
  }

  private ensureSocket(): Promise<void> {
    if (this.sessionId) return Promise.resolve();
    const welcomed = new Promise<void>((resolve) => this.welcomeWaiters.push(resolve));
    if (!this.socket) this.socket = this.attach(WS_URL);
    return welcomed;
  }

  private attach(url: string): SocketLike {
    const socket = this.createSocket(url);
    socket.onmessage = (event) => this.receive(socket, event.data);
    socket.onclose = (event) => {
      if (socket === this.socket) this.fail(new RetryableError(`Koneksi Twitch ditutup (${event.code})`));
    };
    socket.onerror = () => {};
    return socket;
  }

  private armWatchdog(): void {
    clearTimeout(this.watchdog);
    this.watchdog = setTimeout(() => this.fail(new RetryableError('Twitch keepalive timeout')), this.keepaliveMs);
  }

  private receive(socket: SocketLike, data: unknown): void {
    let msg: any;
    try {
      msg = JSON.parse(String(data));
    } catch {
      return;
    }
    const type = msg.metadata?.message_type;
    if (type === 'session_welcome') {
      // Koneksi pengganti (session_reconnect): tutup yang lama setelah welcome baru.
      const old = this.socket;
      this.socket = socket;
      if (old && old !== socket) {
        old.onclose = null;
        old.onmessage = null;
        old.close(1000);
      }
      this.sessionId = msg.payload.session.id;
      this.keepaliveMs = (msg.payload.session.keepalive_timeout_seconds ?? 10) * 1000 + 5000;
      this.welcomeWaiters.splice(0).forEach((resolve) => resolve());
    }
    this.armWatchdog();
    if (type === 'session_reconnect') {
      this.attach(msg.payload.session.reconnect_url);
    } else if (type === 'notification') {
      const sub = msg.payload.subscription.type;
      const draft = normalizeTwitch(sub, msg.payload.event, msg.metadata.message_timestamp);
      if (!draft) return;
      for (const l of this.listeners) if (l.broadcasterId === draft.channelId) l.sink.message(draft);
    } else if (type === 'revocation') {
      const id = msg.payload.subscription.condition?.broadcaster_user_id;
      for (const l of [...this.listeners]) {
        if (l.broadcasterId !== id) continue;
        this.listeners.delete(l);
        this.subscriptions.delete(id);
        l.sink.failed(new FatalAdapterError(`Akses dicabut Twitch: ${msg.payload.subscription.status}`));
      }
    }
  }

  private subscribe(broadcasterId: string): Promise<string[]> {
    let pending = this.subscriptions.get(broadcasterId);
    if (pending) return pending;
    pending = (async () => {
      const create = async (type: string) => {
        const res = await this.auth.api('/eventsub/subscriptions', {
          method: 'POST',
          body: JSON.stringify({
            type,
            version: '1',
            condition: { broadcaster_user_id: broadcasterId, user_id: this.auth.current.userId },
            transport: { method: 'websocket', session_id: this.sessionId },
          }),
        });
        const body = (await res.json().catch(() => ({}))) as any;
        if (res.ok) return String(body.data?.[0]?.id ?? '');
        const message = `Subscribe Twitch gagal (${res.status}): ${body.message ?? ''}`;
        throw res.status === 403 || res.status === 400 ? new FatalAdapterError(message) : new RetryableError(message);
      };
      const chat = await create('channel.chat.message');
      // Event sub/raid bersifat tambahan; kegagalannya tidak memutus chat.
      const notice = await create('channel.chat.notification').catch(() => '');
      return [chat, notice].filter(Boolean);
    })();
    this.subscriptions.set(broadcasterId, pending);
    pending.catch(() => this.subscriptions.delete(broadcasterId));
    return pending;
  }
}

export function createTwitchAdapter(hub: TwitchHub): PlatformAdapter {
  return {
    id: 'twitch',
    capabilities: { read: true, send: false, paidMessages: true, memberships: true, badges: true, requiresAuth: 'oauth' },
    open: (session, sink) => hub.open(session, sink),
  };
}
