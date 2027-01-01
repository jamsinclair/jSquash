import factory from './codec/dec/webp_dec.js';
import module from './codec/dec/webp_dec.wasm';
import { createDecode } from './decode.core.js';

export type { AnimatedFrame, AnimatedImage } from './animation.js';
export type { DecodeAnimatedOptions } from './meta.js';

const core = createDecode(async () => ({ factory, module }));

export const init = core.init;
export const { decodeAnimated, isAnimated } = core;
export default core.decode;
