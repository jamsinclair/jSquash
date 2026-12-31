import factory from './codec/enc/avif_enc_simd.js';
import module from './codec/enc/avif_enc_simd.wasm';
import { createEncode } from './encode.core.js';

const core = createEncode(async () => ({ factory, module }));

export const init = core.init;
export default core.encode;
