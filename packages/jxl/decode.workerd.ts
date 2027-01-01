import factory from './codec/dec/jxl_dec_simd.js';
import module from './codec/dec/jxl_dec_simd.wasm';
import { createDecode } from './decode.core.js';

const core = createDecode(async () => ({ factory, module }));

export const init = core.init;
export default core.decode;
