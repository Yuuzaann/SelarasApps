import { request } from 'node:http';
import { afterEach, expect, it } from 'vitest';
import type { UnifiedMessage } from '@selaras/shared';
import { startOverlayServer, type OverlayServer } from './overlay';

let server: OverlayServer | undefined;
afterEach(() => server?.close());

const get = (port: number, path: string, host = `127.0.0.1:${port}`) =>
  new Promise<number>((resolve, reject) => {
    request({ host: '127.0.0.1', port, path, headers: { host } }, (res) => {
      resolve(res.statusCode!);
      res.destroy();
    }).on('error', reject).end();
  });

it('menolak kunci salah, Host asing, dan path lain', async () => {
  server = await startOverlayServer(0, 'kunci');
  const p = server.port;
  expect(await get(p, '/overlay?key=kunci')).toBe(200);
  expect(await get(p, '/overlay?key=salah')).toBe(403);
  expect(await get(p, '/events')).toBe(403);
  expect(await get(p, '/overlay?key=kunci', 'evil.example')).toBe(403);
  expect(await get(p, '/../settings.json')).toBe(404);
});

it('mengalirkan pesan lewat SSE tanpa field internal', async () => {
  server = await startOverlayServer(0, 'kunci');
  const res = await fetch(`http://127.0.0.1:${server.port}/events?key=kunci`);
  const reader = res.body!.getReader();
  await reader.read();
  server.send([{ id: '1', platform: 'demo', sessionId: 'RAHASIA', author: { id: 'u', displayName: 'Budi', badges: [] }, content: { text: 'hai', parts: [{ type: 'text', text: 'hai' }] }, kind: 'text' } as unknown as UnifiedMessage]);
  const frame = new TextDecoder().decode((await reader.read()).value);
  expect(frame).toContain('event: messages');
  expect(frame).toContain('Budi');
  expect(frame).not.toContain('RAHASIA');
  await reader.cancel();
});

it('port yang sudah dipakai menghasilkan error', async () => {
  server = await startOverlayServer(0, 'a');
  await expect(startOverlayServer(server.port, 'b')).rejects.toThrow(/EADDRINUSE/);
});
