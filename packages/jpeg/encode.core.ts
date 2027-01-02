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
 * Updated to support a partial subset of Jpeg encoding options to be provided.
 * The jpeg options are defaulted to defaults from the meta.ts file.
 */
import type { EncodeOptions } from './meta.js';
import type { MozJPEGModule } from './codec/enc/mozjpeg_enc.js';

import { createCodec, type CodecLoader } from './codec.js';
import { defaultOptions } from './meta.js';

export function createEncode(load: CodecLoader<MozJPEGModule>) {
  const codec = createCodec(load);

  async function encode(
    data: ImageData,
    options: Partial<EncodeOptions> = {},
  ): Promise<ArrayBuffer> {
    if (data.data.length < data.width * data.height * 4) {
      throw new TypeError(
        'The image data is too short for its width and height.',
      );
    }
    const module = await codec.get();
    const _options = { ...defaultOptions, ...options };
    const resultView = module.encode(
      data.data,
      data.width,
      data.height,
      _options,
    );
    // wasm can't run on SharedArrayBuffers, so we hard-cast to ArrayBuffer.
    return resultView.buffer as ArrayBuffer;
  }

  return { init: codec.init, encode };
}
