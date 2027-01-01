import factory from './codec/enc/webp_enc_animated_simd.js';
import { createEncodeAnimated } from './encode-animated.core.js';
import { readWasm } from './read-wasm.node.js';

export type { AnimatedFrame, AnimatedImageInput } from './animation.js';
export type { EncodeOptions } from './meta.js';

const core = createEncodeAnimated(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/webp',
        'webp_enc_animated_simd.wasm',
        () =>
          new URL('./codec/enc/webp_enc_animated_simd.wasm', import.meta.url),
      ),
}));

export const { init, encodeAnimated } = core;
export default encodeAnimated;
