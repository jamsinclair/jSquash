import factory from './codec/dec/webp_dec.js';
import { createDecode } from './decode.core.js';

export type { AnimatedFrame, AnimatedImage } from './animation.js';
export type { DecodeAnimatedOptions } from './meta.js';

const core = createDecode(async () => ({ factory }));

export const init = core.init;
export const { decodeAnimated, isAnimated } = core;
export default core.decode;
