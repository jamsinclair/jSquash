# @jsquash/jpeg

[![npm version](https://badge.fury.io/js/@jsquash%2Fjpeg.svg)](https://badge.fury.io/js/@jsquash%2Fjpeg)

An easy experience for encoding, decoding and optimising JPEG images in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️.

Uses the [MozJPEG](https://github.com/mozilla/mozjpeg) library.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/jpeg
# Or your favourite package manager alternative
```

## Browser support

Version 2 runs in Chrome 93+, Firefox 92+ and Safari 15.4+.

Upgrading from version 1? `init(module)` is now `init({ module })`, and the old form throws. See the [changelog](https://github.com/jamsinclair/jSquash/blob/main/packages/jpeg/CHANGELOG.md) for the other breaking changes.

## Usage

Import `encode` or `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer, options?: DecodeOptions): Promise<ImageData>

Decodes JPEG binary ArrayBuffer to raw RGBA image data.

#### data
Type: `ArrayBuffer`

#### options
Type: `Partial<DecodeOptions>`

The custom options for the decoder. Setting `preserveOrientation` to `true` will rotate the image to the correct orientation based on the metadata tag. By default, this is set to `false`.

#### Example
```js
import { decode } from '@jsquash/jpeg';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input jpeg file
const imageData = await decode(await formData.get('image').arrayBuffer());
```

### encode(data: ImageData, options?: EncodeOptions): Promise<ArrayBuffer>

Encodes raw RGBA image data to JPEG format and resolves to an ArrayBuffer of binary data.

#### data
Type: `ImageData` or `{ data: Uint8ClampedArray | Uint8Array; width: number; height: number }`

The pixels must be RGBA. In Node.js, `data` can be a `Buffer`.

#### options
Type: `Partial<EncodeOptions>`

The MozJPEG encoder options for the output image. [See default values](https://github.com/jamsinclair/jSquash/blob/main/packages/jpeg/meta.ts).

#### Example
```js
import { encode } from '@jsquash/jpeg';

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
const jpegBuffer = await encode(rawImageData);
```

### optimise(data: ArrayBuffer, options?: OptimiseOptions): Promise<ArrayBuffer>

Shrinks an existing JPEG without touching its pixels and resolves to an ArrayBuffer. It reads the stored coefficients and writes them back with optimised Huffman tables and progressive scans, so the decoded image stays identical. It does the same job as mozjpeg's jpegtran.

How much you save depends on the source: 5-9% for most camera and web JPEGs, and close to nothing for images this package already encoded. Reach for it when you have JPEGs from elsewhere and don't want to re-encode and degrade them.

Files under about 1KB can grow with the default options. Set `progressive: false` for those.

#### data
Type: `ArrayBuffer`

The JPEG file to optimise.

#### options
Type: `Partial<OptimiseOptions>`

- `progressive` (default `true`): write progressive scans. Set it to `false` for a baseline JPEG.
- `copyMarkers` (default `'icc'`): which metadata to keep. `'none'` strips everything, `'icc'` keeps the colour profile and any other APP2 data, `'all'` keeps every marker, including EXIF and comments.

Phone photos often store their rotation in EXIF. `'none'` and `'icc'` remove it, so those photos can appear sideways. Use `'all'` to keep the rotation, along with the rest of the EXIF data, such as GPS location.

#### Example
```js
import { optimise } from '@jsquash/jpeg';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming the user selected a JPEG file
const smallerJpeg = await optimise(await formData.get('image').arrayBuffer());
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package.
- **Node.js, Deno and Bun** read `mozjpeg_enc.wasm`, `mozjpeg_dec.wasm` and `mozjpeg_opt.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. Import from `@jsquash/jpeg/encode`, `@jsquash/jpeg/decode` or `@jsquash/jpeg/optimise`, because `@jsquash/jpeg` adds all three Wasm files to your Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/jpeg` external, so Node.js reads the files itself. In Next.js with webpack, add it to `serverExternalPackages`.
2. Read the files yourself and pass them to `init({ module })`.

### init(options?: InitOptions): Promise<void>

`encode` and `decode` each have their own `init`. Call it to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import encode, { init as initEncode } from '@jsquash/jpeg/encode';
import decode, { init as initDecode } from '@jsquash/jpeg/decode';

// Compiled from @jsquash/jpeg/codec/enc/mozjpeg_enc.wasm
await initEncode({ module: encoderModule });
// Compiled from @jsquash/jpeg/codec/dec/mozjpeg_dec.wasm
await initDecode({ module: decoderModule });
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`. If you have bytes, call `await WebAssembly.compile(bytes)` first.
  - `locateFile`: `(path: string, prefix: string) => string`. Returns the URL of a codec file, if you host the files somewhere else. Browsers only.

If you call `encode` or `decode` while its `init` is still running, it waits. If loading fails, `init` rejects and the next call tries again.

## Threads

`encode` and `decode` run on one thread and block the thread that calls them. To keep a page or server responsive, or to process several images at once, call them from [web workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) or Node.js [worker threads](https://nodejs.org/api/worker_threads.html).

There is no multithreaded build, so `init` throws if you pass `threads`. [@jsquash/avif](https://github.com/jamsinclair/jSquash/tree/main/packages/avif#activate-multithreading), [@jsquash/jxl](https://github.com/jamsinclair/jSquash/tree/main/packages/jxl#activate-multithreading) and [@jsquash/oxipng](https://github.com/jamsinclair/jSquash/tree/main/packages/oxipng#activate-multithreading) have one.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
