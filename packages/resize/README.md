# @jsquash/resize

[![npm version](https://badge.fury.io/js/@jsquash%2Fresize.svg)](https://badge.fury.io/js/@jsquash%2Fresize)

An easy experience for resizing images in the browser or V8 environment. Powered by WebAssembly ⚡️ and Rust.

ℹ️ You will need to have an already decoded ImageData object to resize. This can be accomplished by using other jSquash modules or using the Canvas API, if available.

Uses squoosh's [Resize module](https://github.com/GoogleChromeLabs/squoosh/blob/dev/src/features/processors/resize/worker/resize.ts).
Composed of:
- https://github.com/PistonDevelopers/resize
- https://github.com/CryZe/wasmboy-rs/tree/master/hqx

Addtionally we have added support for the Magic Kernel algorithm for resizing images. This is a Rust implementation of the algorithm.
- https://github.com/SevInf/magic-kernel-rust

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/resize
# Or your favourite package manager alternative
```

## Browser support

Version 3 runs in Chrome 96+, Firefox 79+ and Safari 15+. Node.js 20+, Deno, Bun and Cloudflare Workers are supported too.

## Usage

Import `resize` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### resize(data: ImageData, options: ResizeOptions): Promise<ImageData>

Resizes an ImageData object to the specified dimensions.

#### data
Type: `ImageData`

#### options
Type: `Partial<ResizeOptions> & { width: number, height: number }`

The resize options for the output image. [See default values](./meta.ts).
- `width` (number) the width to resize the image to 
- `height` (number) the height to resize the image to
- `method?` (`'triangle'` | `'catrom'` | `'mitchell'` | `'lanczos3'` | `'hqx'` | `'magicKernel'` | `'magicKernelSharp2013'` | `'magicKernelSharp2021'`) the algorithm used to resize the image. Defaults to `lanczos3`.
- `fitMethod?` (`'stretch'` | `'contain'`) whether the image is stretched to fit the dimensions or cropped. Defaults to `stretch`.
- `premultiply?` (boolean) Defaults to `true`
- `linearRGB?` (boolean) Defaults to `true`


#### Example
```js
import { decode } from '@jsquash/jpeg';
import resize from '@jsquash/resize';

const imageBuffer = await fetch('/images/example.jpg').then(res => res.arrayBuffer());
const originalImageData = await decode(imageBuffer);
const resizedImageData = await resize(originalImageData, { height: 300, width: 400 });
```

## Where the Wasm comes from

- **Browsers** fetch the Wasm files next to the package.
- **Node.js, Deno and Bun** read the Wasm files from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/resize` external, so Node.js reads the files itself.
2. Read the files yourself and pass them to `init({ module })`.

| Function | File | Methods |
|---|---|---|
| `initResize` | `lib/resize/pkg/squoosh_resize_bg.wasm` | `triangle`, `catrom`, `mitchell`, `lanczos3`, `hqx` |
| `initHqx` | `lib/hqx/pkg/squooshhqx_bg.wasm` | `hqx` |
| `initMagicKernel` | `lib/magic-kernel/pkg/jsquash_magic_kernel_bg.wasm` | `magicKernel`, `magicKernelSharp2013`, `magicKernelSharp2021` |

### init functions

`initResize`, `initHqx` and `initMagicKernel` load a Wasm file you choose. Call one in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import resize, { initResize, initHqx, initMagicKernel } from '@jsquash/resize';

// Compiled from @jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm
await initResize({ module: resizeModule });

// Only needed for the hqx method
await initHqx({ module: hqxModule });

// Only needed for the magic kernel methods
await initMagicKernel({ module: magicKernelModule });
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`, bytes, a URL or a `Response`. If you have bytes, `WebAssembly.compile(bytes)` also works.

Call the `init` functions before `resize`. Once a Wasm file starts loading, later `init` calls for it have no effect.

If you call `resize` while an `init` function is still running, it waits. If loading fails, `init` rejects and the next call tries again.

