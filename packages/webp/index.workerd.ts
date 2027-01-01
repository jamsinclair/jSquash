export { default as encode } from './encode.workerd.js';
export { encodeAnimated } from './encode-animated.workerd.js';
export {
  default as decode,
  decodeAnimated,
  isAnimated,
} from './decode.workerd.js';
export type {
  AnimatedFrame,
  AnimatedImage,
  AnimatedImageInput,
} from './animation.js';
export type { DecodeAnimatedOptions } from './meta.js';
