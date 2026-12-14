import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { IMAGE_HOSTS, type UnifiedMessage } from '@selaras/shared';
import { OVERLAY_CSS, OVERLAY_HTML, OVERLAY_JS } from './overlay-page';

const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "connect-src 'self'",
  `img-src ${IMAGE_HOSTS.map((h) => `https://${h}`).join(' ')}`,
  "base-uri 'none'",
].join('; ');

/** Hanya field yang perlu ditampilkan yang keluar lewat HTTP. */
const toOverlay = (m: UnifiedMessage) => ({
  id: m.id,
  userKey: `${m.platform}:${m.author.id}`,
  platform: m.platform,
  name: m.author.displayName,
  avatarUrl: m.author.avatarUrl,
  badges: m.author.badges,
  parts: m.content.parts,
  kind: m.kind,
  amount: m.amount?.display,
});

export interface OverlayServer {
  port: number;
  clients(): number;
  send(messages: UnifiedMessage[]): void;
  remove(target: { id?: string; user?: string }): void;
  clear(): void;
  close(): void;
}

/**
 * Server overlay untuk OBS Browser Source. Hanya mendengarkan di 127.0.0.1,
 * hanya-baca, dan butuh kunci yang ada di link.
 */
export function startOverlayServer(port: number, key: string, onClientsChange: () => void = () => {}): Promise<OverlayServer> {
  const streams = new Set<ServerResponse>();
  const broadcast = (event: string, data: unknown) => {
    const frame = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of streams) {
      // Klien macet diputus agar memori tidak menumpuk; EventSource akan menyambung lagi.
      if (res.writableLength > 1_000_000) res.destroy();
      else res.write(frame);
    }
  };

  const handle = (req: IncomingMessage, res: ServerResponse) => {
    const reply = (status: number, type: string, body = '') => {
      res.writeHead(status, {
        'Content-Type': `${type}; charset=utf-8`,
        'Content-Security-Policy': CSP,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
      });
      res.end(body);
    };
    // Cek Host mencegah DNS rebinding dari situs lain yang dibuka di browser.
    const actual = (server.address() as { port: number }).port;
    if (![`127.0.0.1:${actual}`, `localhost:${actual}`].includes(req.headers.host ?? '')) return reply(403, 'text/plain', 'forbidden');
    if (req.method !== 'GET') return reply(405, 'text/plain', 'method not allowed');
    const url = new URL(req.url ?? '/', 'http://127.0.0.1');
    if (url.pathname === '/overlay.js') return reply(200, 'text/javascript', OVERLAY_JS);
    if (url.pathname === '/overlay.css') return reply(200, 'text/css', OVERLAY_CSS);
    if (url.pathname !== '/overlay' && url.pathname !== '/events') return reply(404, 'text/plain', 'not found');
    if (url.searchParams.get('key') !== key) return reply(403, 'text/plain', 'link overlay tidak valid');
    if (url.pathname === '/overlay') return reply(200, 'text/html', OVERLAY_HTML);
    if (streams.size >= 10) return reply(429, 'text/plain', 'terlalu banyak overlay');

    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
    res.write('retry: 2000\n\n');
    streams.add(res);
    onClientsChange();
    res.on('close', () => {
      streams.delete(res);
      onClientsChange();
    });
  };

  const server = createServer(handle);
  const ping = setInterval(() => streams.forEach((res) => res.write(': ping\n\n')), 15_000);

  return new Promise((resolve, reject) => {
    server.once('error', (error) => {
      clearInterval(ping);
      reject(error);
    });
    server.listen(port, '127.0.0.1', () =>
      resolve({
        port: (server.address() as { port: number }).port,
        clients: () => streams.size,
        send: (messages) => streams.size && broadcast('messages', messages.map(toOverlay)),
        remove: (target) => broadcast('remove', target),
        clear: () => broadcast('clear', {}),
        close: () => {
          clearInterval(ping);
          streams.forEach((res) => res.destroy());
          streams.clear();
          server.close();
          server.closeAllConnections();
        },
      }),
    );
  });
}
