# @jsquash/gif

[![npm version](https://badge.fury.io/js/@jsquash%2Fgif.svg)](https://badge.fury.io/js/@jsquash%2Fgif)

An easy experience for encoding and decoding GIF images and animations in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️.

Uses the [rust GIF crate](https://docs.rs/gif/0.14.2/gif/).

A [jSquash](https://github.com/jamsinclair/jSquash) package.

## Installation

```shell
npm install --save @jsquash/gif
# Or your favourite package manager alternative
```

## Browser support

Runs in Chrome 96+, Firefox 79+ and Safari 15+.

## Usage

Import a function and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer, options?: { maxPixels?: number }): Promise<ImageData>

Decodes a GIF to raw RGBA image data. For an animation, you get the first frame.

#### data
Type: `ArrayBuffer`

#### options (optional)
Type: `object`
- `maxPixels` (optional): `number` - The largest image to decode, as width × height. Defaults to `12500000`, which is about 4000x3125. Larger images throw an error. Use `Infinity` for no limit.

A file of a few bytes can claim to be a huge image, so raise `maxPixels` only for files you trust.

#### Example
```js
import { decode } from '@jsquash/gif';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
const imageData = await decode(await formData.get('image').arrayBuffer());
```

### decodeAnimated(data: ArrayBuffer, options?: { maxPixels?: number }): Promise<AnimatedImage>

Decodes every frame of a GIF. A still image gives you one frame.

#### data
Type: `ArrayBuffer`

#### options (optional)
Type: `object`
- `maxPixels` (optional): `number` - The largest image to decode, as width × height. Defaults to `12500000`, which is about 4000x3125. Larger images throw an error. Use `Infinity` for no limit.

#### Returns
Type: `{ frames: { imageData: ImageData; duration: number }[]; loopCount: number }`
- `frames`: each `imageData` is the whole picture, so you can draw any frame without the ones before it. `duration` is in milliseconds.
- `loopCount`: how many times the animation plays. `0` means forever.

Browsers show frames of 10ms or less for 100ms, and `duration` is `100` for those frames too.

If the end of the file is missing or damaged, you get the frames before the damage.

#### Example
```js
import { decodeAnimated } from '@jsquash/gif';

const { frames } = await decodeAnimated(gifBuffer);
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

Checks if a GIF has more than one frame. It doesn't decode any pixels, so it's much faster than `decodeAnimated`.

#### data
Type: `ArrayBuffer`

### encode(data: ImageData): Promise<ArrayBuffer>

Encodes raw RGBA image data as a still GIF.

#### data
Type: `ImageData` or `{ data: Uint8ClampedArray | Uint8Array; width: number; height: number }`

The pixels must be RGBA. In Node.js, `data` can be a `Buffer`.

#### Example
```js
import { encode } from '@jsquash/gif';

const ctx = document.querySelector('canvas').getContext('2d');
const gifBuffer = await encode(ctx.getImageData(0, 0, 320, 240));
```

### encodeAnimated(animation: AnimatedImageInput): Promise<ArrayBuffer>

Encodes frames as an animated GIF. It stores the part of each frame that changed, so small movements make small files.

#### animation
Type: `{ frames: { imageData: ImageDataLike; duration: number }[]; loopCount?: number }`
- `frames`: at least one frame. They must all be the same size.
  - `imageData`: the whole picture. It can be anything that `encode` takes.
  - `duration`: how long to show the frame, in milliseconds.
- `loopCount` (optional): how many times to play the animation, up to `65535`. Defaults to `0`, which means forever.

#### Example
```js
import { encodeAnimated } from '@jsquash/gif';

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

const gifBuffer = await encodeAnimated({ frames });
```

You can also pass in what `decodeAnimated` returns, for example to change the speed:

```js
const animation = await decodeAnimated(gifBuffer);
for (const frame of animation.frames) frame.duration *= 2;
const slowerGif = await encodeAnimated(animation);
```

#### Smoother colours with gifski-wasm

For video clips, photos and gradients, try [gifski-wasm](https://github.com/jamsinclair/gifski-wasm). It uses dithering to hide the bands you can get from `encodeAnimated`, but takes longer to encode. You can pass it the `frames` from the canvas example above:

```js
import encodeGifski from 'gifski-wasm';

const gif = await encodeGifski({
  frames,
  resizeWidth: canvas.width, // gifski shrinks large animations unless you set a size
});
```

gifski-wasm uses the AGPL-3.0 license, and `@jsquash/gif` uses Apache-2.0. [Check what the AGPL means for your project](https://github.com/jamsinclair/gifski-wasm#license) before you use it.

## Limits of the GIF format

- **Colours:** each frame can use up to 256. `encode` and `encodeAnimated` keep your colours if they fit, and pick the closest ones if they don't. There is no dithering, so photos and gradients can show bands. For animations, [gifski-wasm](#smoother-colours-with-gifski-wasm) can hide them.
- **Transparency:** a pixel is either transparent or opaque. Pixels under 50% opacity become transparent and the others opaque.
- **Timing:** durations are in steps of 10ms. The encoder rounds yours and spreads the difference over the next frames, so the total time stays right. The shortest is 20ms, because browsers slow down anything shorter.

## Where the Wasm comes from

All the functions load `codec/pkg/squoosh_gif_bg.wasm`, so you load it once.

- **Browsers** fetch `squoosh_gif_bg.wasm` next to the package.
- **Node.js, Deno and Bun** read `codec/pkg/squoosh_gif_bg.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/gif` external, so Node.js reads the file itself. In Next.js with webpack, add it to `serverExternalPackages`.
2. Read the file yourself and pass it to `init({ module })`.

### init(options?: InitOptions): Promise<void>

Call `init` to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import decode, { init as initDecode } from '@jsquash/gif/decode';

// Compiled from @jsquash/gif/codec/pkg/squoosh_gif_bg.wasm
await initDecode({ module: gifModule });
const image = await decode(gifBuffer);
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`, bytes, a URL or a `Response`. Pass a URL if you host the file somewhere else.

`encode` and `decode` each have their own `init`. You only need to call one, because both use the same Wasm.

Call `init` before `encode` or `decode`. Once the Wasm file starts loading, later `init` calls have no effect.

If you call `encode` or `decode` while `init` is still running, it waits. If loading fails, `init` rejects and the next call tries again.

## Threads

Encoding and decoding run on one thread and block the thread that calls them. To keep a page or server responsive, or to process several images at once, call them from [web workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) or Node.js [worker threads](https://nodejs.org/api/worker_threads.html).

There is no multithreaded build, so `init` throws if you pass `threads`. [@jsquash/avif](https://github.com/jamsinclair/jSquash/tree/main/packages/avif#activate-multithreading), [@jsquash/jxl](https://github.com/jamsinclair/jSquash/tree/main/packages/jxl#activate-multithreading) and [@jsquash/oxipng](https://github.com/jamsinclair/jSquash/tree/main/packages/oxipng#activate-multithreading) have one.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
