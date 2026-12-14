import type { PlatformAdapter } from './adapter';

const NAMES = ['rina_', 'BudiGaming', 'sari.live', 'agus99', 'Dewi', 'kopi_hitam'];
const TEXTS = ['halo semua 👋', 'gas lanjut!', 'audio aman kok', 'spill settingan dong', 'wkwkwk', 'dari Kuningan hadir'];

/** Chat palsu untuk mencoba UI dan load test tanpa kredensial. */
export function createDemoAdapter(intervalMs = 700): PlatformAdapter {
  return {
    id: 'demo',
    capabilities: { read: true, send: false, paidMessages: false, memberships: false, badges: true, requiresAuth: 'none' },
    open(session, sink) {
      let n = 0;
      const run = Math.random().toString(36).slice(2);
      const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)]!;
      const emit = () => {
        const name = pick(NAMES);
        const paid = ++n % 17 === 0;
        const text = pick(TEXTS);
        sink.message({
          platformMessageId: `${run}-${n}`,
          channelId: session.target,
          timestamp: new Date().toISOString(),
          author: { id: name, displayName: name, badges: n % 9 === 0 ? ['moderator'] : [] },
          content: { text, parts: [{ type: 'text', text }] },
          kind: paid ? 'superchat' : 'text',
          amount: paid ? { display: 'Rp10.000', currency: 'IDR' } : undefined,
        });
      };
      const start = setTimeout(() => sink.connected(`Demo: ${session.target}`), 50);
      const timer = setInterval(emit, intervalMs);
      return {
        stop() {
          clearTimeout(start);
          clearInterval(timer);
        },
      };
    },
  };
}
