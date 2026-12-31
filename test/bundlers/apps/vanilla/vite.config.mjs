import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

// Production build. Workers use ES modules, as in examples/web-workers.
// Vite 7 can't build the codecs in a worker with its default format, iife.
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  logLevel: 'warn',
  worker: { format: 'es' },
  build: {
    outDir: fileURLToPath(new URL('../../.tmp/vite/', import.meta.url)),
    emptyOutDir: true,
  },
});
