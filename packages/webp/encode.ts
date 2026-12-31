import { createEncode } from './encode.core.js';
import { simd } from './features.js';

const core = createEncode(async ({ module }) => {
  // A module passed to init is the SIMD build
  if (module || simd())
    return { factory: (await import('./codec/enc/webp_enc_simd.js')).default };
  return { factory: (await import('./codec/enc/webp_enc.js')).default };
});

export const init = core.init;
export default core.encode;
