import { defaultOptions, OptimiseOptions } from './meta.js';
import { createRustCodec, InitOptions, Loader } from './rust-codec.js';

export interface Codec {
  optimise(
    data: Uint8Array,
    level: number,
    interlace: boolean,
    optimiseAlpha: boolean,
  ): Uint8Array;
  optimise_raw(
    data: Uint8ClampedArray,
    width: number,
    height: number,
    level: number,
    interlace: boolean,
    optimiseAlpha: boolean,
  ): Uint8Array;
}

export type { InitOptions };

export function createOptimise(load: Loader<Codec>) {
  const codec = createRustCodec(load);

  async function optimise(
    data: ArrayBuffer | ImageData,
    options: Partial<OptimiseOptions> = {},
  ): Promise<ArrayBuffer> {
    const _options = { ...defaultOptions, ...options };
    const { optimise, optimise_raw } = await codec.get();

    if (data instanceof ImageData) {
      return optimise_raw(
        data.data,
        data.width,
        data.height,
        _options.level,
        _options.interlace,
        _options.optimiseAlpha,
      ).buffer;
    }

    return optimise(
      new Uint8Array(data),
      _options.level,
      _options.interlace,
      _options.optimiseAlpha,
    ).buffer;
  }

  return { init: codec.init, optimise };
}
