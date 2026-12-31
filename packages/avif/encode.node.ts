import { Worker } from 'node:worker_threads';
import factory from './codec/enc/avif_enc_simd.js';
import { createEncode, MAX_THREADS } from './encode.core.js';
import { readWasm } from './read-wasm.node.js';
import { shareThreads } from './threads.node.js';

const loadThreaded = shareThreads(
  '@jsquash/avif',
  () =>
    new Worker(new URL('./encode-thread.node.js', import.meta.url), {
      // Flags such as --input-type stop a worker from loading its file
      execArgv: [],
    }),
  async () => ({
    module: await readWasm(
      '@jsquash/avif',
      'avif_enc_mt_simd.wasm',
      () => new URL('./codec/enc/avif_enc_mt_simd.wasm', import.meta.url),
    ),
    factory: (await import('./codec/enc/avif_enc_mt_simd.js')).default,
  }),
);

const core = createEncode(async ({ module, threads = 1 }) => {
  if (threads > 1) return loadThreaded(Math.min(threads, MAX_THREADS));
  return {
    factory,
    module: module
      ? undefined
      : await readWasm(
          '@jsquash/avif',
          'avif_enc_simd.wasm',
          () => new URL('./codec/enc/avif_enc_simd.wasm', import.meta.url),
        ),
  };
});

export const init = core.init;
export default core.encode;
