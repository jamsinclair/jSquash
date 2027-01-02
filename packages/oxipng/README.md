# @jsquash/oxipng

[![npm version](https://badge.fury.io/js/@jsquash%2Foxipng.svg)](https://badge.fury.io/js/@jsquash%2Foxipng)

An easy experience for optimising PNG images in browsers, Node.js, Deno, Bun and Cloudflare Workers. Powered by WebAssembly ⚡️ and Rust.

Uses the lovely [Oxipng](https://github.com/shssoichiro/oxipng) for PNG optimisation.

A [jSquash](https://github.com/jamsinclair/jSquash) package. Codecs and supporting code derived from the [Squoosh](https://github.com/GoogleChromeLabs/squoosh) app.

## Installation

```shell
npm install --save @jsquash/oxipng
# Or your favourite package manager alternative
```

## Browser support

Version 3 runs in Chrome 96+, Firefox 79+ and Safari 15+. Multithreading also needs cross-origin isolation (see below).

Upgrading from version 2? `init(module)` is now `init({ module })`, and the old form throws. See the [changelog](https://github.com/jamsinclair/jSquash/blob/main/packages/oxipng/CHANGELOG.md) for the other breaking changes.

## Usage

Import `optimise` and call it. In browsers, Node.js 20+, Deno, Bun and Cloudflare Workers, the Wasm loads on first use with no setup.

### optimise(data: ArrayBuffer | ImageData, options?: OptimiseOptions): Promise<ArrayBuffer>

Optimises a PNG image buffer or raw image data and resolves to the optimised PNG image buffer.

#### data
Type: `ArrayBuffer`, `ImageData` or `{ data: Uint8ClampedArray | Uint8Array; width: number; height: number }`

Pass an `ArrayBuffer` for a PNG file. For raw pixels, pass one of the others. The pixels must be RGBA. In Node.js, `data` can be a `Buffer`.

#### options
Type: `Partial<OptimiseOptions>`

The Oxipng optimisation options for the output image. [See default values](https://github.com/jamsinclair/jSquash/blob/main/packages/oxipng/meta.ts).
- `interlace` (boolean) whether to use PNG interlacing. Interlacing increases the size of an optimised image. Defaults to `false`.
- `level` (number) the optimisation level, from 1 to 6. Higher levels compress more and take longer. We don't recommend levels above 4. Defaults to `2`.
- `optimiseAlpha` (boolean) whether Oxipng can alter transparent pixels to improve compression. Defaults to `false`.

#### Example
```js
import { optimise } from '@jsquash/oxipng';

const formEl = document.querySelector('form');
const formData = new FormData(formEl);
// Assuming user selected an input png file
const pngImageBuffer = await formData.get('image').arrayBuffer();

const optimisedPngBuffer = await optimise(pngImageBuffer, { level: 3 });
```

## Where the Wasm comes from

- **Browsers** fetch `squoosh_oxipng_bg.wasm` next to the package.
- **Node.js, Deno and Bun** read `codec/pkg/squoosh_oxipng_bg.wasm` from disk. Deno needs `--allow-read`.
- **Cloudflare Workers** bundle the Wasm when Wrangler builds the Worker.

Server bundlers that don't copy the Wasm next to the output, such as esbuild, Rollup and Vite SSR, need one of these:

1. Keep `@jsquash/oxipng` external, so Node.js reads the file itself. In Next.js with webpack, add it to `serverExternalPackages`.
2. Read the file yourself and pass it to `init({ module })`.

### init(options?: InitOptions): Promise<void>

Call `init` to load a Wasm file you choose, for example in a bundled server or an edge runtime other than Cloudflare Workers:

```js
import { init, optimise } from '@jsquash/oxipng';

// Compiled from @jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm
await init({ module: oxipngModule });
const optimised = await optimise(pngImageBuffer);
```

#### options
Type: `object`
  - `module`: a compiled `WebAssembly.Module`, bytes, a URL or a `Response`. Pass a URL if you host the file somewhere else. A custom module runs on one thread.
  - `threads`: the number of threads for `optimise` in Node.js, Deno and Bun. See [below](#nodejs-deno-and-bun). You can't combine it with `module`.

Call `init` before `optimise`, so that `optimise` doesn't load its own Wasm file first.

If you call `optimise` while `init` is still running, it waits. If loading fails, `init` rejects and the next call tries again.

## Activate Multithreading

### Browsers

`optimise` uses one thread unless you call it from a WebWorker on a cross-origin isolated page. To turn on multithreading:

1. Move your calls to `optimise` into a [WebWorker](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers).
1. Configure your web server to use the following headers (this is [a security requirement](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/SharedArrayBuffer#security_requirements))
    - `Cross-Origin-Opener-Policy: same-origin`
    - `Cross-Origin-Embedder-Policy: require-corp`

With Vite 7, set [`worker.format` to `'es'`](https://github.com/jamsinclair/jSquash#issues-with-vite-7-and-web-workers), or the build fails when your worker imports this package.

Browsers without multithreading fall back to one thread. So does a page that can't load the worker files. Cloudflare Workers use one thread too.

Rollup builds that use `@web/rollup-plugin-import-meta-assets` run `optimise` on one thread, because the plugin doesn't bundle the worker's imports.

### Node.js, Deno and Bun

These use one thread unless you ask for more:

```js
import { init, optimise } from '@jsquash/oxipng';

await init({ threads: 4 });
const optimised = await optimise(pngImageBuffer);
```

- Call `init` once, before `optimise`. You can't change the number of threads after they start, and `init` throws if you try.
- `optimise` still blocks the thread that calls it. In a server, call it from a [worker thread](https://nodejs.org/api/worker_threads.html).
- If you bundle your server with esbuild, Rollup or Vite SSR, keep `@jsquash/oxipng` external. The threads load their own files from the package.

## Known Issues

See [jSquash Project README](https://github.com/jamsinclair/jSquash#known-issues)
