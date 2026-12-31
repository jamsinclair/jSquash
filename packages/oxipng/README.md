# @jsquash/oxipng

[![npm version](https://badge.fury.io/js/@jsquash%2Foxipng.svg)](https://badge.fury.io/js/@jsquash%2Foxipng)

An easy experience for optimising PNG images in the browser. Powered by WebAssembly ⚡️ and Rust.

Uses the lovely [Oxipng](https://github.com/shssoichiro/oxipng) for png optimisation.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/oxipng
# Or your favourite package manager alternative
```

## Browser support

Version 3 runs in Chrome 96+, Firefox 79+ and Safari 15+. Multithreading also needs cross-origin isolation (see below).

## Usage

Import `optimise` and call it. In browsers, Node.js, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### optimise(data: ArrayBuffer | ImageData, options?: OptimiseOptions): Promise<ArrayBuffer>

Optimises a PNG image buffer or raw image data and resolves to the optimised PNG image buffer output

#### data
Type: `ArrayBuffer | ImageData`

#### options
Type: `Partial<OptimiseOptions>`

The Oxipng optimisation options for the output image. [See default values](./meta.ts).
- `interlace` (boolean) whether to use PNG interlacing or not. Interlacing will increase the size of an optimised image.
- `level` (number) is the optimisation level between 1 to 6. The higher the level, the higher the compression. Any level above 4 is not recommended.
- `optimiseAlpha` (boolean) whether to allow transparent pixels to be altered to improve compression.

#### Example
```js
import { optimise } from '@jsquash/oxipng';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input png file
const pngImageBuffer = await formData.get('image').arrayBuffer();

const optimisedPngBuffer = await optimise(pngImageBuffer, { level: 3 });
```

### Where the Wasm comes from

- **Browsers** fetch `squoosh_oxipng_bg.wasm` next to the package.
- **Node.js, Deno and Bun** read `codec/pkg/squoosh_oxipng_bg.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker.

Bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/oxipng` external, so Node.js reads the file itself.
2. Read the file yourself and pass it to `init({ module })`.

### init({ module }): Promise<void>

Call `init` only to load a Wasm file you choose. Pass a compiled `WebAssembly.Module`, or bytes, a URL or a `Response` for the file `codec/pkg/squoosh_oxipng_bg.wasm`:

```js
import { init, optimise } from '@jsquash/oxipng';

const module = await WebAssembly.compile(wasmBytes);
await init({ module });
const optimised = await optimise(pngImageBuffer);
```

- A custom module always runs single-threaded, even in a Worker with threads available.
- Calling `optimise` while `init` is still running waits for it and uses its module.
- If loading fails, `init` rejects and the next call tries again.
- Passing the module directly, as in `init(module)`, throws a `TypeError`.
- To use threads in Node.js, Deno or Bun, call `init({ threads })`. See [Node.js, Deno and Bun](#nodejs-deno-and-bun).

## Activate Multithreading

### Browsers

By default, the optimise function will use a single thread to optimise the image. If you want to speed this up you can enable multithreading with the following.

1. Move your calls to `optimise` into a [WebWorker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).
1. Configure your web server to use the following headers (this is [a security requirement](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer#security_requirements))
    - `Cross-Origin-Opener-Policy: same-origin`
    - `Cross-Origin-Embedder-Policy: require-corp`

This will still only take effect in browsers that support multithreading. If the browser does not support it, it will fallback to single threaded mode. Threads are not used in Cloudflare Workers, and not when you pass your own module to `init`.

### Node.js, Deno and Bun

These use one thread unless you ask for more:

```js
import { init, optimise } from '@jsquash/oxipng';

await init({ threads: 4 });
const optimised = await optimise(pngImageBuffer);
```

- Call `init` once, before `optimise`. You can't change the number of threads after they start.
- `optimise` still blocks the thread that calls it. In a server, call it from a [worker thread](https://nodejs.org/api/worker_threads.html).
- If you bundle your server, keep `@jsquash/oxipng` external. The threads load their own files from the package.
