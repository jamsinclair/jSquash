import type { WebPAnimatedModule } from './codec/enc/webp_enc_animated.js';
import type { EncodeOptions } from './meta.js';

import { readAnimation, type AnimatedImageInput } from './animation.js';
import { createCodec, type CodecLoader } from './codec.js';
import { defaultOptions } from './meta.js';

const MAX_SIZE = 16383;
// 24 bits
const MAX_DURATION = 16777215;

export function createEncodeAnimated(load: CodecLoader<WebPAnimatedModule>) {
  const codec = createCodec(load);

  /** Encodes an animation. The options apply to every frame. */
  async function encodeAnimated(
    animation: AnimatedImageInput,
    options: Partial<EncodeOptions> = {},
  ): Promise<ArrayBuffer> {
    const { width, height, loopCount } = readAnimation(animation);
    if (!isSize(width) || !isSize(height)) {
      throw new TypeError(
        `A WebP can be from 1x1 to ${MAX_SIZE}x${MAX_SIZE}, and this image is ${width}x${height}.`,
      );
    }
    const { frames } = animation;
    const long = frames.findIndex(({ duration }) => duration > MAX_DURATION);
    if (long !== -1) {
      throw new TypeError(
        `A WebP frame can last up to ${MAX_DURATION}ms, and frame ${long} lasts ${frames[long].duration}ms.`,
      );
    }

    const module = await codec.get();
    const result = module.encodeAnimated(frames, width, height, loopCount, {
      ...defaultOptions,
      ...options,
    });
    if (!result) throw new Error('Encoding error.');
    return result.buffer as ArrayBuffer;
  }

  return { init: codec.init, encodeAnimated };
}

function isSize(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_SIZE;
}
