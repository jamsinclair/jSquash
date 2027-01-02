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
 * Notice: I (Jamie Sinclair) have copied this code from the JPEG encode module
 * and modified it to decode JPEG images.
 */

import type { AVIFModule } from './codec/dec/avif_dec.js';
import type { DecodedImage } from './decoded-image.js';
import type { ImageData16bit } from './meta.js';

import { createCodec, type CodecLoader } from './codec.js';

type DecodeOptions = {
  bitDepth?: 8 | 10 | 12 | 16;
};

export function createDecode(load: CodecLoader<AVIFModule>) {
  const codec = createCodec(load);

  async function decode(buffer: ArrayBuffer): Promise<DecodedImage | null>;
  async function decode(
    buffer: ArrayBuffer,
    options: { bitDepth?: 8 },
  ): Promise<DecodedImage | null>;
  async function decode(
    buffer: ArrayBuffer,
    options: { bitDepth: 10 | 12 | 16 },
  ): Promise<ImageData16bit | null>;
  async function decode(
    buffer: ArrayBuffer,
    options?: DecodeOptions,
  ): Promise<DecodedImage | ImageData16bit | null> {
    const module = await codec.get();
    const bitDepth = options?.bitDepth ?? 8;
    const result = module.decode(buffer, bitDepth);
    if (!result) throw new Error('Decoding error');
    return result;
  }

  return { init: codec.init, decode };
}
