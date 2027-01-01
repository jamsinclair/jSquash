import factory from './codec/enc/webp_enc_animated_simd.js';
import module from './codec/enc/webp_enc_animated_simd.wasm';
import { createEncodeAnimated } from './encode-animated.core.js';

export type { AnimatedFrame, AnimatedImageInput } from './animation.js';
export type { EncodeOptions } from './meta.js';

const core = createEncodeAnimated(async () => ({ factory, module }));

export const { init, encodeAnimated } = core;
export default encodeAnimated;
