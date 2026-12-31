import { codec } from './png-codec.js';
import { createEncode } from './encode.core.js';

export type { Encode } from './encode.core.js';

export const init = codec.init;
export default createEncode(codec.get);
