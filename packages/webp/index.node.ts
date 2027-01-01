export { default as encode } from './encode.node.js';
export { encodeAnimated } from './encode-animated.node.js';
export {
  default as decode,
  decodeAnimated,
  isAnimated,
} from './decode.node.js';
export type {
  AnimatedFrame,
  AnimatedImage,
  AnimatedImageInput,
} from './animation.js';
export type { DecodeAnimatedOptions } from './meta.js';
