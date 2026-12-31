import factory from './codec/dec/webp_dec.js';
import module from './codec/dec/webp_dec.wasm';
import { createDecode } from './decode.core.js';

const core = createDecode(async () => ({ factory, module }));

export const init = core.init;
export default core.decode;
