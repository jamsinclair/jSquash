import type { AnimatedFrameInput } from '../../animation.js';
import type { ModuleFactory } from '../../codec.js';
import type { EncodeOptions } from './webp_enc.js';

export interface WebPAnimatedModule {
  encodeAnimated(
    frames: readonly AnimatedFrameInput[],
    width: number,
    height: number,
    loopCount: number,
    options: EncodeOptions,
  ): Uint8Array | null;
}

declare var moduleFactory: ModuleFactory<WebPAnimatedModule>;

export default moduleFactory;
