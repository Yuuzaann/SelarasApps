import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SessionStatus, UnifiedMessage } from '@selaras/shared';
import { backoffDelay, Batcher, createDemoAdapter, Deduplicator, FatalAdapterError, SessionManager, type AdapterSink, type PlatformAdapter } from '../src';

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

function fakeAdapter(id: 'twitch' | 'youtube') {
  const sinks: AdapterSink[] = [];
  const stopped: number[] = [];
  const adapter: PlatformAdapter = {
    id,
    capabilities: createDemoAdapter().capabilities,
    open: (_s, sink) => {
      const n = sinks.push(sink) - 1;
      return { stop: () => void stopped.push(n) };
    },
  };
  return { adapter, sinks, stopped };
}
const draft = (id: string) => ({
  platformMessageId: id, channelId: 'c', timestamp: new Date().toISOString(),
  author: { id: 'u', displayName: 'u', badges: [] },
  content: { text: 'hi', parts: [{ type: 'text' as const, text: 'hi' }] }, kind: 'text' as const,
});

function setup(extra = {}) {
  const tw = fakeAdapter('twitch');
  const yt = fakeAdapter('youtube');
  const messages: UnifiedMessage[] = [];
  const statuses: SessionStatus[] = [];
  const manager = new SessionManager([tw.adapter, yt.adapter], {
    onMessage: (m) => messages.push(m), onStatus: (s) => statuses.push(s),
    backoff: { baseMs: 100, maxMs: 1000 }, maxAttempts: 3, ...extra,
  });
  manager.add({ id: 'a', platform: 'twitch', target: 'x' });
  return { tw, yt, manager, messages, statuses, state: (id = 'a') => manager.statuses().find((s) => s.sessionId === id)!.state };
}

describe('SessionManager', () => {
  it('menggabungkan, memvalidasi, dan mendeduplikasi pesan', () => {
    const { tw, manager, messages } = setup();
    tw.sinks[0]!.connected();
    tw.sinks[0]!.message(draft('1'));
    tw.sinks[0]!.message(draft('1'));
    tw.sinks[0]!.message({ ...draft('2'), kind: 'bogus' as never });
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({ platform: 'twitch', sessionId: 'a' });
    expect(manager.rejected).toBe(1);
  });

  it('reconnect dengan backoff, mengabaikan callback koneksi lama', () => {
    const { tw, messages, state } = setup();
    tw.sinks[0]!.failed(new Error('putus'));
    expect(state()).toBe('reconnecting');
    vi.advanceTimersByTime(100);
    expect(tw.sinks).toHaveLength(2);
    tw.sinks[0]!.message(draft('lama'));
    expect(messages).toHaveLength(0);
  });

  it('circuit breaker setelah gagal beruntun', () => {
    const { tw, state } = setup();
    for (let i = 0; i < 3; i++) {
      tw.sinks.at(-1)!.failed(new Error('x'));
      vi.advanceTimersByTime(1000);
    }
    expect(state()).toBe('error');
    expect(tw.sinks).toHaveLength(3);
  });

  it('error fatal tidak di-retry dan tidak mengganggu sesi lain', () => {
    const { tw, yt, manager, state } = setup();
    manager.add({ id: 'b', platform: 'youtube', target: 'y' });
    yt.sinks[0]!.connected();
    tw.sinks[0]!.failed(new FatalAdapterError('token'));
    vi.advanceTimersByTime(60_000);
    expect(state('a')).toBe('error');
    expect(state('b')).toBe('connected');
    expect(tw.sinks).toHaveLength(1);
  });

  it('timeout connect memicu retry', () => {
    const { tw, state } = setup({ connectTimeoutMs: 500 });
    vi.advanceTimersByTime(500);
    expect(state()).toBe('reconnecting');
    expect(tw.stopped).toContain(0);
  });

  it('stop membatalkan retry', () => {
    const { tw, manager, state } = setup();
    tw.sinks[0]!.failed(new Error('x'));
    manager.stop('a');
    vi.advanceTimersByTime(10_000);
    expect(state()).toBe('stopped');
    expect(tw.sinks).toHaveLength(1);
  });
});

describe('util', () => {
  it('backoff naik dan dibatasi', () => {
    const o = { baseMs: 1000, maxMs: 8000 };
    expect([1, 2, 3, 10].map((n) => backoffDelay(n, o, () => 1))).toEqual([1000, 2000, 4000, 8000]);
  });
  it('dedup berkapasitas terbatas', () => {
    const d = new Deduplicator(2);
    expect(['a', 'b', 'a', 'c', 'b'].map((k) => d.isDuplicate(k))).toEqual([false, false, true, false, false]);
  });
  it('batcher menggabungkan dan membuang yang tertua saat penuh', () => {
    const out: number[][] = [];
    const b = new Batcher<number>((x) => out.push(x), 80, 3);
    [1, 2, 3, 4].forEach((n) => b.push(n));
    vi.advanceTimersByTime(80);
    expect(out).toEqual([[2, 3, 4]]);
    expect(b.dropped).toBe(1);
  });
});
