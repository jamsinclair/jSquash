/**
 * Notice: I (Jamie Sinclair) have copied the structure from the encode module
 * and adapted it to losslessly optimise an existing JPEG.
 */
import type { MozJPEGModule } from './codec/opt/mozjpeg_opt.js';
import type { OptimiseOptions } from './meta.js';

import { createCodec, type CodecLoader } from './codec.js';
import { defaultOptimiseOptions } from './meta.js';

const COPY_MARKERS = { none: 0, icc: 1, all: 2 } as const;

export function createOptimise(load: CodecLoader<MozJPEGModule>) {
  const codec = createCodec(load);

  async function optimise(
    data: ArrayBuffer | ArrayBufferView,
    options: Partial<OptimiseOptions> = {},
  ): Promise<ArrayBuffer> {
    const _options = { ...defaultOptimiseOptions, ...options };
    const module = await codec.get();
    // Respect byteOffset/byteLength so a view into a larger buffer isn't copied.
    const bytes =
      data instanceof ArrayBuffer
        ? new Uint8Array(data)
        : new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    const result = module.optimise(bytes, {
      progressive: _options.progressive,
      copy_markers: COPY_MARKERS[_options.copyMarkers],
    });
    // wasm can't run on SharedArrayBuffers, so we hard-cast to ArrayBuffer.
    return result.buffer as ArrayBuffer;
  }

  return { init: codec.init, optimise };
}
