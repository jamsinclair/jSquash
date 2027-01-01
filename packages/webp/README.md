# @jsquash/webp

[![npm version](https://badge.fury.io/js/@jsquash%2Fwebp.svg)](https://badge.fury.io/js/@jsquash%2Fwebp)

An easy experience for encoding and decoding WebP images in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️.

Uses the [libwebp](https://github.com/webmproject/libwebp) library.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/webp
# Or your favourite package manager alternative
```

## Browser support

Version 2 runs in Chrome 85+, Firefox 79+ and Safari 15+.

Upgrading from version 1? `init(module)` is now `init({ module })`, and the old form throws. See the [changelog](https://github.com/jamsinclair/jSquash/blob/main/packages/webp/CHANGELOG.md) for the other breaking changes.

## Usage

Import `encode` or `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer): Promise<ImageData>

Decodes WebP binary ArrayBuffer to raw RGBA image data.

#### data
Type: `ArrayBuffer`

#### Example
```js
import { decode } from '@jsquash/webp';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input WebP file
const imageData = await decode(await formData.get('image').arrayBuffer());
```

### encode(data: ImageData, options?: EncodeOptions): Promise<ArrayBuffer>

Encodes raw RGBA image data to WebP format and resolves to an ArrayBuffer of binary data.

#### data
Type: `ImageData`

#### options
Type: `Partial<EncodeOptions>`

The WebP encoder options for the output image. [See default values](https://github.com/jamsinclair/jSquash/blob/main/packages/webp/meta.ts).

#### Example
```js
import { encode } from '@jsquash/webp';

async function loadImage(src) {
  const img = document.createElement('img');
  img.src = src;
  await new Promise(resolve => img.onload = resolve);
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [img.width, img.height];
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  return ctx.getImageData(0, 0, img.width, img.height);
}

const rawImageData = await loadImage('/example.png');
const webpBuffer = await encode(rawImageData);
```

#### Lossless Example
```js
import { encode } from '@jsquash/webp';

const rawImageData = await loadImage('/example.png');
// `lossless` takes 1 or 0. Add `exact: 1` to keep the colour of fully transparent pixels.
const webpBuffer = await encode(rawImageData, { lossless: 1 });
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package. They use the SIMD build when the browser supports it.
- **Node.js, Deno and Bun** read `webp_enc_simd.wasm` and `webp_dec.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. Import from `@jsquash/webp/encode` or `@jsquash/webp/decode`, because `@jsquash/webp` adds both Wasm files to your Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/webp` external, so Node.js reads the files itself. In Next.js with webpack, add it to `serverExternalPackages`.
2. Read the files yourself and pass them to `init({ module })`.

### init(options?: InitOptions): Promise<void>

`encode` and `decode` each have their own `init`. Call it to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import encode, { init as initEncode } from '@jsquash/webp/encode';
import decode, { init as initDecode } from '@jsquash/webp/decode';

// Compiled from @jsquash/webp/codec/enc/webp_enc_simd.wasm
await initEncode({ module: encoderModule });
// Compiled from @jsquash/webp/codec/dec/webp_dec.wasm
await initDecode({ module: decoderModule });
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`. The encoder takes `webp_enc_simd.wasm`. If you have bytes, call `await WebAssembly.compile(bytes)` first.
  - `locateFile`: `(path: string, prefix: string) => string`. Returns the URL of a codec file, if you host the files somewhere else. Browsers only.

If you call `encode` or `decode` while its `init` is still running, it waits. If loading fails, `init` rejects and the next call tries again.

## Threads

`encode` and `decode` run on one thread and block the thread that calls them. To keep a page or server responsive, or to process several images at once, call them from [web workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) or Node.js [worker threads](https://nodejs.org/api/worker_threads.html).

With Vite 7, set [`worker.format` to `'es'`](https://github.com/jamsinclair/jSquash#issues-with-vite-7-and-web-workers), or the build fails when your worker imports this package.

There is no multithreaded build, so `init` throws if you pass `threads`. [@jsquash/avif](https://github.com/jamsinclair/jSquash/tree/main/packages/avif#activate-multithreading), [@jsquash/jxl](https://github.com/jamsinclair/jSquash/tree/main/packages/jxl#activate-multithreading) and [@jsquash/oxipng](https://github.com/jamsinclair/jSquash/tree/main/packages/oxipng#activate-multithreading) have one.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
