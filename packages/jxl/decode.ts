import { createDecode } from './decode.core.js';
import { simd } from './features.js';

const core = createDecode(async ({ module }) => {
  // A module passed to init is always the SIMD build
  if (module || simd()) {
    return { factory: (await import('./codec/dec/jxl_dec_simd.js')).default };
  }
  return { factory: (await import('./codec/dec/jxl_dec.js')).default };
});

export const init = core.init;
export default core.decode;
