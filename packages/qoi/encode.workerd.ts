import factory from './codec/enc/qoi_enc.js';
import module from './codec/enc/qoi_enc.wasm';
import { createEncode } from './encode.core.js';

const core = createEncode(async () => ({ factory, module }));

export const init = core.init;
export default core.encode;
