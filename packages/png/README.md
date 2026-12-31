# @jsquash/png

[![npm version](https://badge.fury.io/js/@jsquash%2Fpng.svg)](https://badge.fury.io/js/@jsquash%2Fpng)

An easy experience for encoding and decoding PNG images in the browser. Powered by WebAssembly ⚡️.

Uses the [rust PNG crate](https://docs.rs/png/0.18.1/png/).

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/png
# Or your favourite package manager alternative
```

## Browser support

Version 4 runs in Chrome 96+, Firefox 79+ and Safari 15+.

## Usage

Import `encode` or `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer, options?: { bitDepth?: 8 | 16 }): Promise<ImageData | ImageDataRGBA16>

Decodes PNG binary ArrayBuffer to raw image data.
By default, it decodes to 8-bit RGBA image data.
If `options.bitDepth` is set to 16, it decodes to 16-bit RGBA image data.

#### data
Type: `ArrayBuffer`

#### options (optional)
Type: `object`
- `bitDepth` (optional): `8 | 16` - The desired bit depth of the output. Defaults to `8`.

The 16-bit result is a plain object with `data` (a `Uint16Array`), `width` and `height`. Its pixels are a copy, so they stay valid after later calls.

#### Example
```js
import { decode } from '@jsquash/png';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Decode to 8-bit RGBA
const imageData8bit = await decode(await formData.get('image').arrayBuffer());
// Decode to 16-bit RGBA
const imageData16bit = await decode(await formData.get('image').arrayBuffer(), { bitDepth: 16 });
```

### encode(data: ImageData | ImageDataRGBA16, options?: { bitDepth?: 8 | 16 }): Promise<ArrayBuffer>

> ℹ️ You may want to use the [@jsquash/oxipng](/packages/oxipng) package instead. It can both optimise and encode to PNG directly from raw image data (8-bit images only).

Encodes raw RGB image data to PNG format and resolves to an ArrayBuffer of binary data.

Can optionally specify the bit depth of the output PNG. The default is 8-bit.

#### data
Type: `ImageData` or for 16-bit images `{ data: Uint16Array; width: number; height: number; }`

For 16-bit images, pass each sample as a number from 0 to 65535. `encode` writes the big-endian bytes PNG requires, so don't swap them yourself.

#### Example
```js
import { encode } from '@jsquash/png';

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

const rawImageData = await loadImage('/example.jpg');
const pngBuffer = await encode(rawImageData);
```

#### Example with 16-bit image data
```js
import { encode } from '@jsquash/png';

async function create16bitImage(src) {
  const pixels = new Uint16Array(4 * 256 * 256);
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = Math.floor(Math.random() * 65535); // R
    pixels[i + 1] = Math.floor(Math.random() * 65535); // G
    pixels[i + 2] = Math.floor(Math.random() * 65535); // B
    pixels[i + 3] = 65535; // A
  }
  return {
    data: pixels,
    width: 256,
    height: 256,
  };
}

const rawImageData = await create16bitImage();
const png16bitBuffer = await encode(rawImageData, { bitDepth: 16 });
```

## Where the Wasm comes from

Both `encode` and `decode` load `codec/pkg/squoosh_png_bg.wasm`, so one load serves both.

- **Browsers** fetch `squoosh_png_bg.wasm` next to the package.
- **Node.js, Deno and Bun** read `codec/pkg/squoosh_png_bg.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker.

Bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/png` external, so Node.js reads the file itself.
2. Read the file yourself and pass it to `init({ module })`.

### init({ module }): Promise<void>

Call `init` only to load a Wasm file you choose. Pass a compiled `WebAssembly.Module`, or bytes, a URL or a `Response` for the file `codec/pkg/squoosh_png_bg.wasm`:

```js
import decode, { init as initDecode } from '@jsquash/png/decode';
import encode, { init as initEncode } from '@jsquash/png/encode';

const module = await WebAssembly.compile(wasmBytes);
await initDecode({ module });
await initEncode({ module });
const image = await decode(pngBuffer);
```

- `encode` and `decode` each export their own `init`. Calling either one is enough, because both use the same Wasm.
- Call `init` before `encode` or `decode`. Once the Wasm file starts loading, later `init` calls have no effect.
- Calling `encode` or `decode` while `init` is still running waits for it and uses its module.
- If loading fails, `init` rejects and the next call tries again.
- Passing the module directly, as in `init(module)`, throws a `TypeError`.
- `init` takes no `threads` option. This codec always runs on one thread.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
