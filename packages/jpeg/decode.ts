import factory from './codec/dec/mozjpeg_dec.js';
import { createDecode } from './decode.core.js';

const core = createDecode(async () => ({ factory }));

export const init = core.init;
export default core.decode;
