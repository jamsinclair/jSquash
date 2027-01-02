import type { WorkerResizeOptions } from './meta.js';
import type { DecodedImage } from './decoded-image.js';
import type { resize as wasmResize } from './lib/resize/pkg/squoosh_resize.js';
import type { resize as wasmHqx } from './lib/hqx/pkg/squooshhqx.js';
import type { resize as wasmMagicKernel } from './lib/magic-kernel/pkg/jsquash_magic_kernel.js';
import { checkImageData, type ImageDataLike } from './image-data.js';
import { defaultOptions } from './meta.js';
import { createRustCodec, Loader } from './rust-codec.js';
import { getContainOffsets } from './util.js';

export type { InitOptions } from './rust-codec.js';

const MAGIC_KERNEL_METHODS = [
  'magicKernel',
  'magicKernelSharp2013',
  'magicKernelSharp2021',
];

interface HqxResizeOptions extends WorkerResizeOptions {
  method: 'hqx';
}

interface MagicKernelResizeOptions extends WorkerResizeOptions {
  method: 'magicKernel' | 'magicKernelSharp2013' | 'magicKernelSharp2021';
}

function optsIsHqxOpts(opts: WorkerResizeOptions): opts is HqxResizeOptions {
  return opts.method === 'hqx';
}

function optsIsMagicKernelOpts(
  opts: WorkerResizeOptions,
): opts is MagicKernelResizeOptions {
  return MAGIC_KERNEL_METHODS.includes(opts.method);
}

// ImageData.data can be a view into a larger buffer, so keep its offset and length
function asUint8(data: ImageDataLike['data']): Uint8Array {
  return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
}

// Uint32Array views need 4-byte alignment, so only copy when unaligned
function asUint32(data: ImageDataLike['data']): Uint32Array {
  return data.byteOffset % 4 === 0
    ? new Uint32Array(data.buffer, data.byteOffset, data.byteLength / 4)
    : new Uint32Array(asUint8(data).slice().buffer);
}

function crop(
  data: ImageDataLike,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
): ImageData {
  const source = data.data;
  const output = new Uint8ClampedArray(sw * sh * 4);
  const rowBytes = sw * 4;

  // Copy into a new buffer so the caller's ImageData is not modified
  for (let y = 0; y < sh; y += 1) {
    const start = ((y + sy) * data.width + sx) * 4;
    output.set(source.subarray(start, start + rowBytes), y * rowBytes);
  }

  return new ImageData(output, sw, sh);
}

interface ClampOpts {
  min?: number;
  max?: number;
}

function clamp(
  num: number,
  { min = Number.MIN_VALUE, max = Number.MAX_VALUE }: ClampOpts,
): number {
  return Math.min(Math.max(num, min), max);
}

/** Resize methods by index */
const resizeMethods: WorkerResizeOptions['method'][] = [
  'triangle',
  'catrom',
  'mitchell',
  'lanczos3',
];

interface Loaders {
  resize: Loader<typeof wasmResize>;
  hqx: Loader<typeof wasmHqx>;
  magicKernel: Loader<typeof wasmMagicKernel>;
}

export function createResize(load: Loaders) {
  const resizeCodec = createRustCodec(load.resize, { name: 'initResize' });
  const hqxCodec = createRustCodec(load.hqx, { name: 'initHqx' });
  const magicKernelCodec = createRustCodec(load.magicKernel, {
    name: 'initMagicKernel',
  });

  async function hqx(
    input: ImageDataLike,
    opts: HqxResizeOptions,
  ): Promise<ImageDataLike> {
    const wasmHqx = await hqxCodec.get();

    const widthRatio = opts.width / input.width;
    const heightRatio = opts.height / input.height;
    const ratio = Math.max(widthRatio, heightRatio);
    const factor = clamp(Math.ceil(ratio), { min: 1, max: 4 }) as 1 | 2 | 3 | 4;

    if (factor === 1) return input;

    const result = wasmHqx(
      asUint32(input.data),
      input.width,
      input.height,
      factor,
    );

    return new ImageData(
      new Uint8ClampedArray(result.buffer),
      input.width * factor,
      input.height * factor,
    );
  }

  async function magicKernel(
    input: ImageDataLike,
    opts: MagicKernelResizeOptions,
  ): Promise<DecodedImage> {
    const wasmMagicKernel = await magicKernelCodec.get();

    return wasmMagicKernel(
      asUint8(input.data),
      input.width,
      input.height,
      opts.width,
      opts.height,
      opts.method,
    );
  }

  async function resize(
    data: ImageDataLike,
    overrideOptions: Partial<WorkerResizeOptions> & {
      width: number;
      height: number;
    },
  ): Promise<DecodedImage> {
    checkImageData(data);
    let options: WorkerResizeOptions = {
      ...(defaultOptions as WorkerResizeOptions),
      ...overrideOptions,
    };
    let input: ImageDataLike = data;

    if (optsIsHqxOpts(options)) {
      input = await hqx(input, options);
      // Regular resize to make up the difference
      options = { ...options, method: 'catrom' };
    }

    if (options.fitMethod === 'contain') {
      // Use input, not data, as hqx may have already upscaled the image
      const { sx, sy, sw, sh } = getContainOffsets(
        input.width,
        input.height,
        options.width,
        options.height,
      );
      input = crop(
        input,
        Math.round(sx),
        Math.round(sy),
        Math.round(sw),
        Math.round(sh),
      );
    }

    if (optsIsMagicKernelOpts(options)) {
      return magicKernel(input, options);
    }

    const wasmResize = await resizeCodec.get();

    const result = wasmResize(
      asUint8(input.data),
      input.width,
      input.height,
      options.width,
      options.height,
      resizeMethods.indexOf(options.method),
      options.premultiply,
      options.linearRGB,
    );

    return new ImageData(
      new Uint8ClampedArray(result.buffer),
      options.width,
      options.height,
    );
  }

  return {
    resize,
    initResize: resizeCodec.init,
    initHqx: hqxCodec.init,
    initMagicKernel: magicKernelCodec.init,
  };
}
