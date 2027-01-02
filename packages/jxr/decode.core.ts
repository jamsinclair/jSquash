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
 * Notice: I (Jamie Sinclair) have copied this code from the original and modified
 * to align with the jSquash project structure.
 */
import type { JXRModule } from './codec/dec/jxr_dec.js';
import type { DecodedImage } from './decoded-image.js';
import type { ImageDataFloat32 } from './meta.js';

import { createCodec, type CodecLoader } from './codec.js';

type DecodeOptions = {
  bitDepth?: 8 | 32;
};

export function createDecode(load: CodecLoader<JXRModule>) {
  const codec = createCodec(load);

  async function decode(
    buffer: ArrayBuffer,
    options?: { bitDepth?: 8 },
  ): Promise<DecodedImage>;
  async function decode(
    buffer: ArrayBuffer,
    options: { bitDepth: 32 },
  ): Promise<ImageDataFloat32>;
  async function decode(
    buffer: ArrayBuffer,
    options?: DecodeOptions,
  ): Promise<DecodedImage | ImageDataFloat32> {
    const bitDepth = options?.bitDepth ?? 8;
    if (bitDepth !== 8 && bitDepth !== 32) {
      throw new TypeError('decode() needs a bitDepth of 8 or 32.');
    }
    const module = await codec.get();
    const result = module.decode(buffer, bitDepth);
    if (!result) throw new Error('Decoding error');
    return result;
  }

  return { init: codec.init, decode };
}
