# @jsquash/qoi

[![npm version](https://badge.fury.io/js/@jsquash%2Fqoi.svg)](https://badge.fury.io/js/@jsquash%2Fqoi)

An easy experience for encoding and decoding the "Quite Ok Image Format" in the browser. Powered by WebAssembly ⚡️.

Uses the [official QOI](https://github.com/phoboslab/qoi) library.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/qoi
# Or your favourite package manager alternative
```

## Browser support

Version 2 runs in Chrome 93+, Firefox 92+ and Safari 15.4+.

## Usage

Import `encode` or `decode` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### decode(data: ArrayBuffer): Promise<ImageData>

Decodes QOI binary ArrayBuffer to raw RGB image data.

#### data
Type: `ArrayBuffer`

#### Example
```js
import { decode } from '@jsquash/qoi';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input qoi file
const imageData = await decode(await formData.get('image').arrayBuffer());
```

### encode(data: ImageData): Promise<ArrayBuffer>

Encodes raw RGB image data to QOI format and resolves to an ArrayBuffer of binary data.

#### data
Type: `ImageData`

#### Example
```js
import { encode } from '@jsquash/qoi';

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
const qoiBuffer = await encode(rawImageData);
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm next to the package.
- **Node.js, Deno and Bun** read `qoi_enc.wasm` and `qoi_dec.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. Import from `@jsquash/qoi/encode` or `@jsquash/qoi/decode`, because `@jsquash/qoi` adds both Wasm files to your Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/qoi` external, so Node.js reads the files itself.
2. Read the files yourself and pass them to `init({ module })`.

### init(options?: InitOptions): Promise<void>

`encode` and `decode` each have their own `init`. Call it to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import encode, { init as initEncode } from '@jsquash/qoi/encode';
import decode, { init as initDecode } from '@jsquash/qoi/decode';

// Compiled from @jsquash/qoi/codec/enc/qoi_enc.wasm
await initEncode({ module: encoderModule });
// Compiled from @jsquash/qoi/codec/dec/qoi_dec.wasm
await initDecode({ module: decoderModule });
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`. If you have bytes, call `await WebAssembly.compile(bytes)` first.
  - `locateFile`: `(path: string, prefix: string) => string`. Returns the URL of a codec file, if you host the files somewhere else. Browsers only.

If you call `encode` or `decode` while its `init` is still running, it waits. If loading fails, `init` rejects and the next call tries again.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
