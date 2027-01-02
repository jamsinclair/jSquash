# @jsquash/avif

[![npm version](https://badge.fury.io/js/@jsquash%2Favif.svg)](https://badge.fury.io/js/@jsquash%2Favif)

An easy experience for encoding and decoding AVIF images in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️.

Uses the [libavif](https://github.com/AOMediaCodec/libavif) library.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/avif
# Or your favourite package manager alternative
```

## Browser support

Version 3 runs in Chrome 93+, Firefox 92+ and Safari 15.4+. Multithreading also needs cross-origin isolation (see below).

Upgrading from version 2? `init(module)` is now `init({ module })`, and the old form throws. See the [changelog](https://github.com/jamsinclair/jSquash/blob/main/packages/avif/CHANGELOG.md) for the other breaking changes.

## Usage

Import `encode` or `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer, options?: DecodeOptions): Promise<ImageData | ImageData16bit>

Decodes AVIF binary ArrayBuffer to raw RGBA image data.

#### data
Type: `ArrayBuffer`

#### options (optional)
Type: `object`
  - `bitDepth`: `8 | 10 | 12 | 16` (default: `8`). Specifies the desired bit depth of the decoded image data.
    - If `bitDepth` is `8` (or not provided), the function returns a standard `ImageData` object.
    - If `bitDepth` is `10`, `12`, or `16`, the function returns an `ImageData`-like object. The `data` property will be a `Uint16Array`.

#### Example
```js
import { decode } from '@jsquash/avif';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input avif file
const imageData = await decode(await formData.get('image').arrayBuffer());
```

### encode(data: ImageData, options?: EncodeOptions): Promise<ArrayBuffer>

Encodes raw RGBA image data to AVIF format and resolves to an ArrayBuffer of binary data.

#### data
Type: `ImageData` or `{ data: Uint8ClampedArray | Uint8Array; width: number; height: number }`

The pixels must be RGBA. In Node.js, `data` can be a `Buffer`.

#### options
Type: `Partial<EncodeOptions>`

The AVIF encoder options for the output image. [See default values](https://github.com/jamsinclair/jSquash/blob/main/packages/avif/meta.ts).

> [!NOTE]
> To encode images with a bit depth greater than 8, the `data` property of the image object must be a `Uint16Array`. The pixel values will need to be in the appropriate range for the bit depth.

#### Example
```js
import { encode } from '@jsquash/avif';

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
const avifBuffer = await encode(rawImageData);
```

#### Lossless Example
```js
import { encode } from '@jsquash/avif';

const rawImageData = await loadImage('/example.png');
// Lossless encoding can be achieved by setting the `lossless` option to `true`
const avifBuffer = await encode(rawImageData, { lossless: true });
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package. `encode` picks a SIMD, multithreaded or basic build to suit the browser.
- **Node.js, Deno and Bun** read `avif_enc_simd.wasm` and `avif_dec.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. `encode` uses one thread there. Import from `@jsquash/avif/encode` or `@jsquash/avif/decode`, because `@jsquash/avif` adds both Wasm files to your Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/avif` external, so Node.js reads the files itself. In Next.js with webpack, add it to `serverExternalPackages`. Turbopack needs no setup.
2. Read the files yourself and pass them to `init({ module })`.

### init(options?: InitOptions): Promise<void>

`encode` and `decode` each have their own `init`. Call it to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import encode, { init as initEncode } from '@jsquash/avif/encode';
import decode, { init as initDecode } from '@jsquash/avif/decode';

// Compiled from @jsquash/avif/codec/enc/avif_enc_simd.wasm
await initEncode({ module: encoderModule });
// Compiled from @jsquash/avif/codec/dec/avif_dec.wasm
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

### Node.js, Deno and Bun

These use one thread unless you ask for more:

```js
import encode, { init } from '@jsquash/avif/encode';

await init({ threads: 4 });
const avifBuffer = await encode(rawImageData);
```

- Call `init` once, before `encode`. You can't change the number of threads after they start, and `init` throws if you try.
- You can use up to 64 threads. If you ask for more, you get 64.
- The encoded bytes differ from a single-threaded encode. In our test, the file was 0.1% bigger.
- `encode` still blocks the thread that calls it. In a server, call it from a [worker thread](https://nodejs.org/api/worker_threads.html).
- If you bundle your server with esbuild, Rollup or Vite SSR, keep `@jsquash/avif` external. The threads load their own files from the package.

## Colour accuracy

`decode` uses libavif's own YUV to RGB conversion. We left out [libyuv](https://chromium.googlesource.com/libyuv/libyuv/), a faster converter that libavif also supports, because it changes pixel values. Compared with an exact conversion, we measured:

- 8-bit images: up to 2 out of 255 per colour value in full-range files, and up to 17 in limited-range BT.709 and BT.2020 files
- 10-bit images decoded to 8-bit: a slight green tint, and white at 254 in limited-range files
- 12-bit 4:2:0 images decoded to 8-bit: rough colour edges

libyuv would cut decode time by about 20%. Chrome matched our libyuv test build, so its pixels can differ from the ones `decode` returns.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
