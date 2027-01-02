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
 * and modified it to decode PNG images.
 */

import type {
  decode as pngDecode,
  decode_rgba16 as pngDecodeRgba16,
} from './codec/pkg/squoosh_png.js';
import type { DecodedImage } from './decoded-image.js';

export interface ImageDataRGBA16 {
  data: Uint16Array;
  width: number;
  height: number;
}

export interface DecodeOptions {
  bitDepth?: 8 | 16;
}

export interface Decode {
  (data: ArrayBuffer, options: { bitDepth: 16 }): Promise<ImageDataRGBA16>;
  (data: ArrayBuffer, options?: { bitDepth?: 8 }): Promise<DecodedImage>;
}

interface Codec {
  decode: typeof pngDecode;
  decode_rgba16: typeof pngDecodeRgba16;
}

export function createDecode(getCodec: () => Promise<Codec>): Decode {
  async function decode(
    data: ArrayBuffer,
    options: DecodeOptions = {},
  ): Promise<DecodedImage | ImageDataRGBA16> {
    const codec = await getCodec();
    const input = new Uint8Array(data);

    if (options.bitDepth === 16) {
      const result = codec.decode_rgba16(input);
      try {
        // result.data is a view of wasm memory, which the next call can move
        return {
          data: result.data.slice(),
          width: result.width,
          height: result.height,
        };
      } finally {
        result.free();
      }
    }

    return codec.decode(input);
  }

  return decode as Decode;
}
