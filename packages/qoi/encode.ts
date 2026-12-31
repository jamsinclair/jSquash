import factory from './codec/enc/qoi_enc.js';
import { createEncode } from './encode.core.js';

const core = createEncode(async () => ({ factory }));

export const init = core.init;
export default core.encode;
