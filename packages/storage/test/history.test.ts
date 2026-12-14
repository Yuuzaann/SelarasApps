import { expect, it } from 'vitest';
import type { UnifiedMessage } from '@selaras/shared';
import { HistoryStore } from '../src';

const msg = (id: string, receivedAt: string) =>
  ({ platform: 'demo', channelId: 'c', platformMessageId: id, sessionId: 's', receivedAt }) as UnifiedMessage;

it('menulis tanpa duplikat, prune sesuai retensi, clear', () => {
  const store = new HistoryStore(':memory:');
  const now = Date.parse('2026-01-10T00:00:00Z');
  store.write([msg('old', '2026-01-01T00:00:00Z'), msg('new', '2026-01-09T12:00:00Z'), msg('new', '2026-01-09T12:00:00Z')]);
  expect(store.recent()).toHaveLength(2);
  store.prune(1, now);
  expect(store.recent().map((m) => m.platformMessageId)).toEqual(['new']);
  store.clear();
  expect(store.recent()).toEqual([]);
  store.close();
});
