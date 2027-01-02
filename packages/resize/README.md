# @jsquash/resize

[![npm version](https://badge.fury.io/js/@jsquash%2Fresize.svg)](https://badge.fury.io/js/@jsquash%2Fresize)

An easy experience for resizing images in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️ and Rust.

ℹ️ `resize` takes a decoded `ImageData` object. Decode your image with another jSquash package, or with the Canvas API in browsers.

Uses Squoosh's [Resize module](https://github.com/GoogleChromeLabs/squoosh/blob/dev/src/features/processors/resize/worker/resize.ts).
Composed of:
- https://github.com/PistonDevelopers/resize
- https://github.com/CryZe/wasmboy-rs/tree/master/hqx

We also added the Magic Kernel resize algorithm, using this Rust implementation:
- https://github.com/SevInf/magic-kernel-rust

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/resize
# Or your favourite package manager alternative
```

## Browser support

Version 3 runs in Chrome 96+, Firefox 79+ and Safari 15+.

Upgrading from version 2? `initResize(module)` is now `initResize({ module })`, and `initHqx` and `initMagicKernel` changed the same way. The old form throws. See the [changelog](https://github.com/jamsinclair/jSquash/blob/main/packages/resize/CHANGELOG.md) for the other breaking changes.

## Usage

Import `resize` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### resize(data: ImageData, options: ResizeOptions): Promise<ImageData>

Resizes an ImageData object to the specified dimensions.

#### data
Type: `ImageData` or `{ data: Uint8ClampedArray | Uint8Array; width: number; height: number }`

The pixels must be RGBA. In Node.js, `data` can be a `Buffer`.

#### options
Type: `Partial<ResizeOptions> & { width: number, height: number }`

The resize options for the output image. [See default values](https://github.com/jamsinclair/jSquash/blob/main/packages/resize/meta.ts).
- `width` (number) the width to resize the image to
- `height` (number) the height to resize the image to
- `method?` (`'triangle'` | `'catrom'` | `'mitchell'` | `'lanczos3'` | `'hqx'` | `'magicKernel'` | `'magicKernelSharp2013'` | `'magicKernelSharp2021'`) the algorithm used to resize the image. Defaults to `lanczos3`.
- `fitMethod?` (`'stretch'` | `'contain'`) whether the image is stretched to fit the dimensions or cropped. Defaults to `stretch`.
- `premultiply?` (boolean) multiplies the colours by their alpha before the resize, and reverses it after. Defaults to `true`.
- `linearRGB?` (boolean) converts the colours from sRGB to linear RGB for the resize. Defaults to `true`.

The magic kernel methods ignore `premultiply` and `linearRGB`.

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
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker. Your Worker includes the files for all the resize methods.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/resize` external, so Node.js reads the files itself. In Next.js with webpack, add it to `serverExternalPackages`.
2. Read the files yourself and pass them to the [`init` functions](#init-functions).

### init functions

`initResize`, `initHqx` and `initMagicKernel` load a Wasm file you choose. Call the ones your resize method needs, for example in a bundled server or an edge runtime other than Cloudflare Workers:

| Function | File | Methods |
|---|---|---|
| `initResize` | `lib/resize/pkg/squoosh_resize_bg.wasm` | `triangle`, `catrom`, `mitchell`, `lanczos3`, `hqx` |
| `initHqx` | `lib/hqx/pkg/squooshhqx_bg.wasm` | `hqx` |
| `initMagicKernel` | `lib/magic-kernel/pkg/jsquash_magic_kernel_bg.wasm` | `magicKernel`, `magicKernelSharp2013`, `magicKernelSharp2021` |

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
  - `module`: a compiled `WebAssembly.Module`, bytes, a URL or a `Response`. Pass a URL if you host the file somewhere else.

Call the `init` functions before `resize`. Once a Wasm file starts loading, later `init` calls for it have no effect.

If you call `resize` while an `init` function is still running, it waits. If loading fails, the `init` function rejects and the next call tries again.

## Threads

`resize` runs on one thread and blocks the thread that calls it. To keep a page or server responsive, or to process several images at once, call it from [web workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) or Node.js [worker threads](https://nodejs.org/api/worker_threads.html).

There is no multithreaded build, so the `init` functions throw if you pass `threads`.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
