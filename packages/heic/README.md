# @jsquash/heic

[![npm version](https://badge.fury.io/js/@jsquash%2Fheic.svg)](https://badge.fury.io/js/@jsquash%2Fheic)

An easy experience for decoding HEIC images, such as iPhone photos, in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️.

Uses [libheif](https://github.com/strukturag/libheif) and [libde265](https://github.com/strukturag/libde265). This package has no encoder.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/heic
# Or your favourite package manager alternative
```

## Browser support

Runs in Chrome 93+, Firefox 92+ and Safari 15.4+.

## Usage

Import `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer): Promise<ImageData>

Decodes HEIC binary ArrayBuffer to raw RGBA image data. It applies the rotation stored in the file. If the file has several images, it decodes the primary one.

#### data
Type: `ArrayBuffer`

#### Example
```js
import { decode } from '@jsquash/heic';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input heic file
const imageData = await decode(await formData.get('image').arrayBuffer());
```

#### Convert to JPEG
```js
import { decode } from '@jsquash/heic';
import { encode } from '@jsquash/jpeg';

const imageData = await decode(heicBuffer);
const jpegBuffer = await encode(imageData);
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package.
- **Node.js, Deno and Bun** read `heic_dec.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. See [Known Issues](#known-issues) for the memory limit.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/heic` external, so Node.js reads the file itself. In Next.js with webpack, add it to `serverExternalPackages`.
2. Read the file yourself and pass it to `init({ module })`.

### init(options?: InitOptions): Promise<void>

Call `init` to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import decode, { init } from '@jsquash/heic/decode';

// Compiled from @jsquash/heic/codec/dec/heic_dec.wasm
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

- Large photos use a lot of memory. Decoding a 12MP photo takes about 130 MB, which is over the 128 MB limit in Cloudflare Workers. A 5MP photo takes about 55 MB.
- `decode` returns 8-bit pixels, including for 10-bit images.
- `decode` doesn't convert colours to sRGB. iPhone photos use the Display P3 colour space, so their colours can look less vivid.

See also the [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)

## License

The code in this package uses the Apache License 2.0. The Wasm contains libheif and libde265, which use the LGPL, version 3 or later. See [LICENSE.codec.md](https://github.com/jamsinclair/jSquash/blob/main/packages/heic/codec/LICENSE.codec.md) for the notices, source code links and how to rebuild the Wasm with your own version of either library.
