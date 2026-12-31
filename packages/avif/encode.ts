import { createEncode } from './encode.core.js';
import { simd, threads } from './features.js';

const isNode = () =>
  typeof process !== 'undefined' && process.release?.name === 'node';
const isCloudflareWorker = () =>
  (globalThis.caches as any)?.default !== undefined;

const core = createEncode(async ({ module }) => {
  // A module passed to init is always the single-threaded SIMD build
  if (module) {
    return { factory: (await import('./codec/enc/avif_enc_simd.js')).default };
  }
  if (!simd()) {
    return { factory: (await import('./codec/enc/avif_enc.js')).default };
  }
  if (!isNode() && !isCloudflareWorker() && threads()) {
    return {
      factory: (await import('./codec/enc/avif_enc_mt_simd.js')).default,
    };
  }
  return { factory: (await import('./codec/enc/avif_enc_simd.js')).default };
});

export const init = core.init;
export default core.encode;
