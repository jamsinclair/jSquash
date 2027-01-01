import { codec } from './gif-codec.workerd.js';
import { createEncode } from './encode.core.js';

export type { AnimatedFrame, AnimatedImageInput } from './animation.js';

export const init = codec.init;
export const { encode, encodeAnimated } = createEncode(codec.get);
export default encode;
