import { createReadStream, existsSync } from 'node:fs';
import { basename, extname, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const SAMPLES_DEV = resolve(import.meta.dirname, 'samples/dev');
const SAMPLES_DEMO = resolve(import.meta.dirname, 'samples/demo');

const IMAGE_TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
};

function devIllustrations(dir: string): Plugin {
  return {
    name: 'keywords:dev-illustrations',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/illustrations', (req, res, next) => {
        const name = basename(decodeURIComponent((req.url ?? '').split('?')[0] ?? ''));
        const file = resolve(dir, name);
        const type = IMAGE_TYPES[extname(name).toLowerCase()];
        if (!type || !existsSync(file)) {
          next();
          return;
        }
        res.setHeader('Content-Type', type);
        createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig(({ command }) => {
  const samples = command === 'serve' ? SAMPLES_DEV : SAMPLES_DEMO;
  return {
    plugins: [react(), devIllustrations(resolve(SAMPLES_DEV, 'illustrations'))],
    resolve: {
      alias: { '@samples': samples },
    },
    worker: {
      format: 'es',
    },
    test: {
      include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
      environment: 'node',
    },
  };
});
