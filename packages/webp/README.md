# @jsquash/webp

[![npm version](https://badge.fury.io/js/@jsquash%2Fwebp.svg)](https://badge.fury.io/js/@jsquash%2Fwebp)

An easy experience for encoding and decoding WebP images and animations in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️.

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

Import a function and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer): Promise<ImageData>

Decodes WebP binary ArrayBuffer to raw RGBA image data. For an animation, you get the first frame.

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

### decodeAnimated(data: ArrayBuffer, options?: { maxPixels?: number }): Promise<AnimatedImage>

Decodes every frame of a WebP. A still image gives you one frame.

#### data
Type: `ArrayBuffer`

#### options (optional)
Type: `object`
- `maxPixels` (optional): `number` - The largest image to decode, as width × height. Defaults to `12500000`, which is about 4000x3125. Larger images throw an error. Use `Infinity` for no limit.

#### Returns
Type: `{ frames: { imageData: ImageData; duration: number }[]; loopCount: number }`
- `frames`: each `imageData` is the whole picture, so you can draw any frame without the ones before it. `duration` is in milliseconds.
- `loopCount`: how many times the animation plays. `0` means forever.

If the end of the file is missing or damaged, `decodeAnimated` throws an error.

#### Example
```js
import { decodeAnimated } from '@jsquash/webp';

const { frames } = await decodeAnimated(webpBuffer);
const ctx = document.querySelector('canvas').getContext('2d');

for (const { imageData, duration } of frames) {
  ctx.putImageData(imageData, 0, 0);
  await new Promise((resolve) => setTimeout(resolve, duration));
}
```

#### Memory

`decodeAnimated` keeps all the frames in memory. They take `width × height × 4 × frames` bytes, so 100 frames at 640x480 need 123MB. Cloudflare Workers have a limit of 128MB.

`maxPixels` limits the size of the image and not the number of frames. A small file can still hold thousands of frames, so take care with files from people you don't trust.

### isAnimated(data: ArrayBuffer): Promise<boolean>

Checks if a WebP has more than one frame. It doesn't decode any pixels, so it's much faster than `decodeAnimated`.

#### data
Type: `ArrayBuffer`

### encode(data: ImageData, options?: EncodeOptions): Promise<ArrayBuffer>

Encodes raw RGBA image data to WebP format and resolves to an ArrayBuffer of binary data.

#### data
Type: `ImageData` or `{ data: Uint8ClampedArray | Uint8Array; width: number; height: number }`

The pixels must be RGBA. In Node.js, `data` can be a `Buffer`.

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

### encodeAnimated(animation: AnimatedImageInput, options?: EncodeOptions): Promise<ArrayBuffer>

Encodes frames as an animated WebP. It has its own Wasm file, which browsers download the first time you call it.

#### animation
Type: `{ frames: { imageData: ImageDataLike; duration: number }[]; loopCount?: number }`
- `frames`: at least one frame. They must all be the same size.
  - `imageData`: the whole picture. It can be anything that `encode` takes.
  - `duration`: how long to show the frame, in milliseconds.
- `loopCount` (optional): how many times to play the animation, up to `65535`. Defaults to `0`, which means forever.

The encoder joins frames that are the same and adds up their durations, so the file can have fewer frames than you passed in. If that leaves one frame, you get a still image with no duration or loop count.

#### options
Type: `Partial<EncodeOptions>`

The same options as `encode`. They apply to every frame.

#### Example
```js
import { encodeAnimated } from '@jsquash/webp';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const frames = [];

for (let x = 0; x < canvas.width; x += 10) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillRect(x, 20, 40, 40);
  frames.push({
    imageData: ctx.getImageData(0, 0, canvas.width, canvas.height),
    duration: 50,
  });
}

const webpBuffer = await encodeAnimated({ frames });
```

#### Convert a GIF

[@jsquash/gif](https://github.com/jamsinclair/jSquash/tree/main/packages/gif) uses the same format for animations, so you can pass its result to `encodeAnimated`:

```js
import { decodeAnimated } from '@jsquash/gif';
import { encodeAnimated } from '@jsquash/webp';

const animation = await decodeAnimated(gifBuffer);
// Leave out `lossless` for lossy compression
const webpBuffer = await encodeAnimated(animation, { lossless: 1 });
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package. They use the SIMD build when the browser supports it.
- **Node.js, Deno and Bun** read the Wasm files from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. Import from `@jsquash/webp/encode`, `@jsquash/webp/decode` or `@jsquash/webp/encode-animated`, because `@jsquash/webp` adds all three Wasm files to your Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/webp` external, so Node.js reads the files itself. In Next.js with webpack, add it to `serverExternalPackages`.
2. Read the files yourself and pass them to `init({ module })`.

### init(options?: InitOptions): Promise<void>

`encode`, `decode` and `encodeAnimated` each have their own `init`. `decodeAnimated` and `isAnimated` share the one from `decode`. Call it to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import encode, { init as initEncode } from '@jsquash/webp/encode';
import decode, { init as initDecode } from '@jsquash/webp/decode';
import encodeAnimated, { init as initEncodeAnimated } from '@jsquash/webp/encode-animated';

// Compiled from @jsquash/webp/codec/enc/webp_enc_simd.wasm
await initEncode({ module: encoderModule });
// Compiled from @jsquash/webp/codec/dec/webp_dec.wasm
await initDecode({ module: decoderModule });
// Compiled from @jsquash/webp/codec/enc/webp_enc_animated_simd.wasm
await initEncodeAnimated({ module: animatedEncoderModule });
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`. `encode` takes `webp_enc_simd.wasm`, and `encodeAnimated` takes `webp_enc_animated_simd.wasm`. If you have bytes, call `await WebAssembly.compile(bytes)` first.
  - `locateFile`: `(path: string, prefix: string) => string`. Returns the URL of a codec file, if you host the files somewhere else. Browsers only.

If you call a function while its `init` is still running, it waits. If loading fails, `init` rejects and the next call tries again.

## Threads

These functions run on one thread and block the thread that calls them. To keep a page or server responsive, or to process several images at once, call them from [web workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) or Node.js [worker threads](https://nodejs.org/api/worker_threads.html).

With Vite 7, set [`worker.format` to `'es'`](https://github.com/jamsinclair/jSquash#issues-with-vite-7-and-web-workers), or the build fails when your worker imports this package.

There is no multithreaded build, so `init` throws if you pass `threads`. [@jsquash/avif](https://github.com/jamsinclair/jSquash/tree/main/packages/avif#activate-multithreading), [@jsquash/jxl](https://github.com/jamsinclair/jSquash/tree/main/packages/jxl#activate-multithreading) and [@jsquash/oxipng](https://github.com/jamsinclair/jSquash/tree/main/packages/oxipng#activate-multithreading) have one.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
