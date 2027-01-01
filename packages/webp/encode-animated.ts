import { createEncodeAnimated } from './encode-animated.core.js';
import { simd } from './features.js';

export type { AnimatedFrame, AnimatedImageInput } from './animation.js';
export type { EncodeOptions } from './meta.js';

const core = createEncodeAnimated(async ({ module }) => {
  // A module passed to init is the SIMD build
  if (module || simd())
    return {
      factory: (await import('./codec/enc/webp_enc_animated_simd.js')).default,
    };
  return {
    factory: (await import('./codec/enc/webp_enc_animated.js')).default,
  };
});

export const { init, encodeAnimated } = core;
export default encodeAnimated;
