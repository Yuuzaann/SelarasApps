import { rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { build } from 'esbuild';
import { build as viteBuild } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
await rm(resolve(root, 'dist'), { recursive: true, force: true });

for (const [entry, name] of [['main/main.ts', 'main'], ['preload/preload.ts', 'preload'], ['worker/worker.ts', 'worker']]) {
  await build({
    entryPoints: [resolve(root, 'src', entry)],
    outfile: resolve(root, 'dist', `${name}.cjs`),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    external: ['electron'],
    logLevel: 'warning',
  });
}
await viteBuild({
  configFile: false,
  root: resolve(root, 'src/renderer'),
  base: './',
  plugins: [react(), tailwindcss()],
  build: { outDir: resolve(root, 'dist/renderer'), emptyOutDir: true },
  logLevel: 'warn',
});
