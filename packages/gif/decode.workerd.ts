import { codec } from './gif-codec.workerd.js';
import { createDecode } from './decode.core.js';

export type { AnimatedFrame, AnimatedImage } from './animation.js';
export type { DecodeOptions } from './meta.js';

export const init = codec.init;
export const { decode, decodeAnimated, isAnimated } = createDecode(codec.get);
export default decode;
