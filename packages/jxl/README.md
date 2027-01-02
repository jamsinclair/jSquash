# @jsquash/jxl

[![npm version](https://badge.fury.io/js/@jsquash%2Fjxl.svg)](https://badge.fury.io/js/@jsquash%2Fjxl)

An easy experience for encoding and decoding JPEG XL images in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️.

⚠️ Only one stable browser supports displaying JPEG XL [so far](https://caniuse.com/jpegxl). This package is intended for experimentation and testing.

Uses the [libjxl](https://github.com/libjxl/libjxl) library.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/jxl
# Or your favourite package manager alternative
```

## Browser support

Version 2 runs in Chrome 93+, Firefox 92+ and Safari 15.4+. Multithreading also needs cross-origin isolation (see below).

With brotli, the encoder's Wasm is about 710 KB and the decoder's is about 150 KB.

Upgrading from version 1? `init(module)` is now `init({ module })`, and the old form throws. See the [changelog](https://github.com/jamsinclair/jSquash/blob/main/packages/jxl/CHANGELOG.md) for the other breaking changes.

## Usage

Import `encode` or `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer): Promise<ImageData>

Decodes JPEG XL binary ArrayBuffer to raw RGBA image data.

#### data
Type: `ArrayBuffer`

#### Example
```js
import { decode } from '@jsquash/jxl';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input JPEG XL file
const imageData = await decode(await formData.get('image').arrayBuffer());
```

### encode(data: ImageData, options?: EncodeOptions): Promise<ArrayBuffer>

Encodes raw RGBA image data to JPEG XL format and resolves to an ArrayBuffer of binary data.

#### data
Type: `ImageData` or `{ data: Uint8ClampedArray | Uint8Array; width: number; height: number }`

The pixels must be RGBA. In Node.js, `data` can be a `Buffer`.

#### options
Type: `Partial<EncodeOptions>`

The JPEG XL encoder options for the output image. [See default values](https://github.com/jamsinclair/jSquash/blob/main/packages/jxl/meta.ts).

#### Example
```js
import { encode } from '@jsquash/jxl';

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
const jxlBuffer = await encode(rawImageData);
```

#### Lossless Example
```js
import { encode } from '@jsquash/jxl';

const rawImageData = await loadImage('/example.png');
// Lossless encoding can be achieved by setting the `lossless` option to `true`
const jxlBuffer = await encode(rawImageData, { lossless: true });
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package. `encode` picks a SIMD, multithreaded or basic build to suit the browser, and `decode` picks SIMD or basic.
- **Node.js, Deno and Bun** read `jxl_enc_simd.wasm` and `jxl_dec_simd.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. `encode` uses one thread there. Import from `@jsquash/jxl/encode` or `@jsquash/jxl/decode`, because `@jsquash/jxl` adds both Wasm files to your Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/jxl` external, so Node.js reads the files itself. In Next.js with webpack, add it to `serverExternalPackages`. Turbopack needs no setup.
2. Read the files yourself and pass them to `init({ module })`.

### init(options?: InitOptions): Promise<void>

`encode` and `decode` each have their own `init`. Call it to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import encode, { init as initEncode } from '@jsquash/jxl/encode';
import decode, { init as initDecode } from '@jsquash/jxl/decode';

// Compiled from @jsquash/jxl/codec/enc/jxl_enc_simd.wasm
await initEncode({ module: encoderModule });
// Compiled from @jsquash/jxl/codec/dec/jxl_dec_simd.wasm
await initDecode({ module: decoderModule });
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`. If you have bytes, call `await WebAssembly.compile(bytes)` first. A custom module runs on one thread.
  - `locateFile`: `(path: string, prefix: string) => string`. Returns the URL of a codec file, if you host the files somewhere else. Browsers only. `encode` doesn't use it for its worker file, because browsers block workers from another origin.
  - `threads`: the number of threads for `encode` in Node.js, Deno and Bun. See [below](#nodejs-deno-and-bun). You can't combine it with `module`.

If you call `encode` or `decode` while its `init` is still running, it waits. If loading fails, `init` rejects and the next call tries again.

## Activate Multithreading

### Browsers

`encode` uses one thread unless your page is cross-origin isolated. To turn on multithreading:

1. Move your calls to `encode` into a [WebWorker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).
1. Configure your web server to use the following headers (this is [a security requirement](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer#security_requirements))
    - `Cross-Origin-Opener-Policy: same-origin`
    - `Cross-Origin-Embedder-Policy: require-corp`

With Vite 7, set [`worker.format` to `'es'`](https://github.com/jamsinclair/jSquash#issues-with-vite-7-and-web-workers), or the build fails when your worker imports this package.

Browsers without multithreading or SIMD fall back to one thread. So does a page that can't load the encoder's worker file.

Safari uses one thread, because the threaded encoder crashed pages in our tests with WebKit 27.2.

### Node.js, Deno and Bun

These use one thread unless you ask for more:

```js
import encode, { init } from '@jsquash/jxl/encode';

await init({ threads: 4 });
const jxlBuffer = await encode(rawImageData);
```

- Call `init` once, before `encode`. You can't change the number of threads after they start, and `init` throws if you try.
- Lossy images gain the most. In our test with a 2048x1365 photo, 4 threads made lossy encoding 2.6x faster and lossless encoding 1.2x faster.
- `encode` still blocks the thread that calls it. In a server, call it from a [worker thread](https://nodejs.org/api/worker_threads.html).
- If you bundle your server with esbuild, Rollup or Vite SSR, keep `@jsquash/jxl` external. The threads load their own files from the package.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
