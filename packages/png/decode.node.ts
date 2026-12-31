import { codec } from './png-codec.node.js';
import { createDecode } from './decode.core.js';

export type { DecodeOptions, ImageDataRGBA16 } from './decode.core.js';

export const init = codec.init;
export const decode = createDecode(codec.get);
export default decode;
