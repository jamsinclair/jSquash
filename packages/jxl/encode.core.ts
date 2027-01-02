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
 * Updated to support a partial subset of JPEG XL encoding options to be provided.
 * The options are defaulted to defaults from the meta.ts file.
 */
import type { EncodeOptions } from './meta.js';
import type { JXLModule } from './codec/enc/jxl_enc.js';

import { createCodec, type CodecLoader } from './codec.js';
import { checkImageData, type ImageDataLike } from './image-data.js';
import { defaultOptions } from './meta.js';

export function createEncode(load: CodecLoader<JXLModule>) {
  const codec = createCodec(load, { threads: true });

  async function encode(
    data: ImageDataLike,
    options: Partial<EncodeOptions> = {},
  ): Promise<ArrayBuffer> {
    checkImageData(data);
    const _options = { ...defaultOptions, ...options };

    if (_options.lossless) {
      if (options.quality !== undefined && options.quality !== 100) {
        console.warn(
          'JXL lossless: Quality setting is ignored when lossless is enabled (quality must be 100).',
        );
      }

      if (options.lossyModular) {
        console.warn(
          'JXL lossless: LossyModular setting is ignored when lossless is enabled (lossyModular must be false).',
        );
      }

      if (options.lossyPalette) {
        console.warn(
          'JXL lossless: LossyPalette setting is ignored when lossless is enabled (lossyPalette must be false).',
        );
      }

      _options.quality = 100;
      _options.lossyModular = false;
      _options.lossyPalette = false;
    }

    const module = await codec.get();
    const output = module.encode(data.data, data.width, data.height, _options);
    if (!output) {
      throw new Error('Encoding error.');
    }

    return output.buffer as ArrayBuffer;
  }

  return { init: codec.init, encode };
}
