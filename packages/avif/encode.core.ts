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
 * Notice: I (Jamie Sinclair) have modified this file.
 * Updated to support a partial subset of Avif encoding options to be provided.
 * The avif options are defaulted to defaults from the meta.ts file.
 */
import type { EncodeOptions, ImageData16bit } from './meta.js';
import type { AVIFModule } from './codec/enc/avif_enc.js';

import { createCodec, type CodecLoader } from './codec.js';
import { defaultOptions } from './meta.js';

/** The encoder fails if it gets more threads than this. */
export const MAX_THREADS = 64;

export function createEncode(load: CodecLoader<AVIFModule>) {
  const codec = createCodec(load, { threads: true });

  async function encode(data: ImageData): Promise<ArrayBuffer>;
  async function encode(
    data: ImageData,
    options: Partial<EncodeOptions> & { bitDepth?: 8 },
  ): Promise<ArrayBuffer>;
  async function encode(
    data: ImageData16bit,
    options: Partial<EncodeOptions> & { bitDepth: 10 | 12 },
  ): Promise<ArrayBuffer>;
  async function encode(
    data: ImageData | ImageData16bit,
    options: Partial<EncodeOptions> = {},
  ): Promise<ArrayBuffer> {
    const _options = { ...defaultOptions, ...options };

    if (
      _options.bitDepth !== 8 &&
      _options.bitDepth !== 10 &&
      _options.bitDepth !== 12
    ) {
      throw new Error('Invalid bit depth. Supported values are 8, 10, or 12.');
    }

    if (!(data.data instanceof Uint16Array) && _options.bitDepth !== 8) {
      throw new Error(
        'Invalid image data for bit depth. Must use Uint16Array for bit depths greater than 8.',
      );
    }

    if (data.data.length < data.width * data.height * 4) {
      throw new TypeError(
        'The image data is too short for its width and height.',
      );
    }

    if (_options.lossless) {
      if (options.quality !== undefined && options.quality !== 100) {
        console.warn(
          'AVIF lossless: Quality setting is ignored when lossless is enabled (quality must be 100).',
        );
      }
      if (
        options.qualityAlpha !== undefined &&
        options.qualityAlpha !== 100 &&
        options.qualityAlpha !== -1
      ) {
        console.warn(
          'AVIF lossless: QualityAlpha setting is ignored when lossless is enabled (qualityAlpha must be 100 or -1).',
        );
      }
      if (options.subsample !== undefined && options.subsample !== 3) {
        console.warn(
          'AVIF lossless: Subsample setting is ignored when lossless is enabled (subsample must be 3 for YUV444).',
        );
      }

      _options.quality = 100;
      _options.qualityAlpha = -1;
      _options.subsample = 3;
    }

    const module = await codec.get();
    const output = module.encode(
      // The pixels can be a view into a larger buffer, so keep the offset and length
      new Uint8Array(
        data.data.buffer,
        data.data.byteOffset,
        data.data.byteLength,
      ),
      data.width,
      data.height,
      _options,
    );

    if (!output) {
      throw new Error('Encoding error.');
    }

    return output.buffer;
  }

  return { init: codec.init, encode };
}
