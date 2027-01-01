import factory from './codec/dec/webp_dec.js';
import { createDecode } from './decode.core.js';
import { readWasm } from './read-wasm.node.js';

export type { AnimatedFrame, AnimatedImage } from './animation.js';
export type { DecodeAnimatedOptions } from './meta.js';

const core = createDecode(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/webp',
        'webp_dec.wasm',
        () => new URL('./codec/dec/webp_dec.wasm', import.meta.url),
      ),
}));

export const init = core.init;
export const { decodeAnimated, isAnimated } = core;
export default core.decode;
