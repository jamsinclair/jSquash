# @jsquash/jpeg

[![npm version](https://badge.fury.io/js/@jsquash%2Fjpeg.svg)](https://badge.fury.io/js/@jsquash%2Fjpeg)

An easy experience for encoding and decoding JPEG images in the browser. Powered by WebAssembly ⚡️.

Uses the [MozJPEG](https://github.com/mozilla/mozjpeg) library.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/jpeg
# Or your favourite package manager alternative
```

## Browser support

Version 2 runs in Chrome 93+, Firefox 92+ and Safari 15.4+.

## Usage

Import `encode` or `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer, options?: DecodeOptions): Promise<ImageData>

Decodes JPEG binary ArrayBuffer to raw RGB image data.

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

Encodes raw RGB image data to JPEG format and resolves to an ArrayBuffer of binary data.

#### data
Type: `ImageData`

#### options
Type: `Partial<EncodeOptions>`

The MozJPEG encoder options for the output image. [See default values](./meta.ts).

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

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package.
- **Node.js, Deno and Bun** read `mozjpeg_enc.wasm` and `mozjpeg_dec.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. Import from `@jsquash/jpeg/encode` or `@jsquash/jpeg/decode`, because `@jsquash/jpeg` adds both Wasm files to your Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/jpeg` external, so Node.js reads the files itself.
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

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
