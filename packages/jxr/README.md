# @jsquash/jxr

[![npm version](https://badge.fury.io/js/@jsquash%2Fjxr.svg)](https://badge.fury.io/js/@jsquash%2Fjxr)

An easy experience for decoding JPEG XR images, such as Windows HDR screenshots, in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️.

Uses [a maintained fork of jxrlib](https://github.com/mircomir/jxrlib), Microsoft's JPEG XR library. This package has no encoder.

JPEG XR files end in `.jxr`, `.wdp` or `.hdp`. For JPEG XL (`.jxl`), use [@jsquash/jxl](https://github.com/jamsinclair/jSquash/tree/main/packages/jxl).

A [jSquash](https://github.com/jamsinclair/jSquash) package. Supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/jxr
# Or your favourite package manager alternative
```

## Browser support

Runs in Chrome 93+, Firefox 92+ and Safari 15.4+.

## Usage

Import `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer, options?: DecodeOptions): Promise<ImageData>

Decodes JPEG XR binary ArrayBuffer to raw RGBA image data. It applies the rotation stored in the file.

If an image is brighter than standard white, `decode` tone maps it: it darkens the image to fit the highlights into 8 bits.

#### data
Type: `ArrayBuffer`

#### options
Type: `Partial<DecodeOptions>`
  - `bitDepth`: `8 | 32` (default: `8`). The bit depth of the decoded image data.
    - `8` returns a standard `ImageData` object in sRGB.
    - `32` returns an `ImageData`-like object. The `data` property is a `Float32Array` of linear RGBA values with no tone mapping. `1.0` is standard white, and HDR highlights go above it.

#### Example
```js
import { decode } from '@jsquash/jxr';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input jxr file
const imageData = await decode(await formData.get('image').arrayBuffer());
```

#### Convert to JPEG
```js
import { decode } from '@jsquash/jxr';
import { encode } from '@jsquash/jpeg';

const imageData = await decode(jxrBuffer);
const jpegBuffer = await encode(imageData);
```

#### Get the HDR values
```js
import { decode } from '@jsquash/jxr';

const { data, width, height } = await decode(jxrBuffer, { bitDepth: 32 });
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package.
- **Node.js, Deno and Bun** read `jxr_dec.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. See [Known Issues](#known-issues) for the memory limit.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/jxr` external, so Node.js reads the file itself. In Next.js with webpack, add it to `serverExternalPackages`.
2. Read the file yourself and pass it to `init({ module })`.

### init(options?: InitOptions): Promise<void>

Call `init` to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import decode, { init } from '@jsquash/jxr/decode';

// Compiled from @jsquash/jxr/codec/dec/jxr_dec.wasm
await init({ module: decoderModule });
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`. If you have bytes, call `await WebAssembly.compile(bytes)` first.
  - `locateFile`: `(path: string, prefix: string) => string`. Returns the URL of a codec file, if you host the files somewhere else. Browsers only.

If you call `decode` while `init` is still running, it waits. If loading fails, `init` rejects and the next call tries again.

## Threads

`decode` runs on one thread and blocks the thread that calls it. To keep a page or server responsive, or to process several images at once, call it from [web workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) or Node.js [worker threads](https://nodejs.org/api/worker_threads.html).

There is no multithreaded build, so `init` throws if you pass `threads`. [@jsquash/avif](https://github.com/jamsinclair/jSquash/tree/main/packages/avif#activate-multithreading), [@jsquash/jxl](https://github.com/jamsinclair/jSquash/tree/main/packages/jxl#activate-multithreading) and [@jsquash/oxipng](https://github.com/jamsinclair/jSquash/tree/main/packages/oxipng#activate-multithreading) have one.

## Known Issues

- HDR images use a lot of memory. Decoding a 3440x1440 HDR screenshot takes about 100 MB, plus 20 MB for the result and 9 MB for the file. That is over the 128 MB limit in Cloudflare Workers.
- `decode` rejects CMYK and YUV images, and images with other kinds of colour channels.
- `decode` ignores colour profiles.

See also the [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)

## License

The code in this package uses the Apache License 2.0. The Wasm contains jxrlib, which uses the BSD 2-Clause License. See [LICENSE.codec.md](https://github.com/jamsinclair/jSquash/blob/main/packages/jxr/codec/LICENSE.codec.md) for its notice.
