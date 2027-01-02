/**
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * Notice: I (Jamie Sinclair) have modified this file to accept an ArrayBuffer instead of typed array.
 */
import type { AnimatedImage } from './animation.js';
import type { WebPModule } from './codec/dec/webp_dec.js';
import type { DecodedImage } from './decoded-image.js';

import { createCodec, type CodecLoader } from './codec.js';
import {
  defaultDecodeAnimatedOptions,
  type DecodeAnimatedOptions,
} from './meta.js';

export function createDecode(load: CodecLoader<WebPModule>) {
  const codec = createCodec(load);

  /** Decodes a still image, or the first frame of an animation. */
  async function decode(buffer: ArrayBuffer): Promise<DecodedImage> {
    const module = await codec.get();
    const result = module.decode(buffer);
    if (!result) throw new Error('Decoding error');
    return result;
  }

  /** Decodes every frame. A still image gives one frame. */
  async function decodeAnimated(
    buffer: ArrayBuffer,
    options?: Partial<DecodeAnimatedOptions>,
  ): Promise<AnimatedImage> {
    const maxPixels = readMaxPixels(options);
    const module = await codec.get();
    const result = module.decodeAnimated(buffer, maxPixels);
    if (!result) throw new Error('Decoding error');
    if (!('frames' in result)) {
      throw new Error(
        `Could not decode the WebP: the image is ${result.width}x${result.height}, which is over the limit of ${maxPixels} pixels. Pass a higher maxPixels to decode it.`,
      );
    }
    return result;
  }

  /** Checks if there is more than one frame, without decoding any. */
  async function isAnimated(buffer: ArrayBuffer): Promise<boolean> {
    const module = await codec.get();
    const count = module.countFrames(buffer);
    if (count === 0) throw new Error('Decoding error');
    return count > 1;
  }

  return { init: codec.init, decode, decodeAnimated, isAnimated };
}

function readMaxPixels({
  maxPixels = defaultDecodeAnimatedOptions.maxPixels,
}: Partial<DecodeAnimatedOptions> = {}): number {
  if (typeof maxPixels !== 'number' || !(maxPixels > 0)) {
    throw new TypeError(
      'maxPixels must be a number above 0. Use Infinity for no limit.',
    );
  }
  return maxPixels;
}
