import type { AnimatedImage } from '../../animation.js';
import type { ModuleFactory } from '../../codec.js';
import type { DecodedImage } from '../../decoded-image.js';

export interface WebPModule {
  decode(data: BufferSource): DecodedImage | null;
  /** Gives only the size if the image has more than `maxPixels`. */
  decodeAnimated(
    data: BufferSource,
    maxPixels: number,
  ): AnimatedImage | { width: number; height: number } | null;
  /** Gives 0 if the file is damaged. */
  countFrames(data: BufferSource): number;
}

declare var moduleFactory: ModuleFactory<WebPModule>;

export default moduleFactory;
