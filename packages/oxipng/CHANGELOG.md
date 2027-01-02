# Changelog

## @jsquash/oxipng@3.1.0

### Adds

- `optimise` takes plain objects with `data`, `width` and `height`, so you don't need an `ImageData`. `data` can be a `Uint8Array` or a Node.js `Buffer`.
  - Delete any `@ts-expect-error` comments above calls that pass a plain object. TypeScript reports them as unused.

### Fixes

- `optimise` works with an `ImageData` that another library created. It used to treat it as a PNG file and throw.

## @jsquash/oxipng@3.0.1

### Changes

- `optimise` throws a clearer error if the image data is too short for its width and height

## @jsquash/oxipng@3.0.0

### Breaking Changes

- Raises the minimum browser versions to Chrome 96, Firefox 79 and Safari 15. The Wasm uses reference types and bulk memory.
- Optimised files no longer keep C2PA manifests (`caBX` chunks) or `iDOT` chunks. Any edit already invalidates them.
- `init` takes an options object. Replace `init(module)` with `init({ module })`:

  ```js
  // Before
  await init(wasmModule);
  // After
  await init({ module: wasmModule });
  ```

  The old form throws a `TypeError` that names `init({ module })`.
- Deep imports need a full file name, such as `@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm`. Extensionless paths only resolve for `@jsquash/oxipng/optimise` and `@jsquash/oxipng/meta`.

### Adds

- Loads the Wasm automatically in browsers, Node.js, Deno, Bun and Cloudflare Workers. Node.js, Deno, Bun and Workers need no setup. Bundlers that don't copy the Wasm (esbuild, Rollup, Vite SSR) need the package kept external or `init({ module })`.
- `init` is exported from the package root.
- Multithreading in Node.js, Deno and Bun. Call `init({ threads: 4 })` before `optimise` to turn it on.

### Changes

- Upgrades oxipng to v10.2.1. Without multithreading, it optimises about 1.3x faster at the default level and about 2x faster at levels 3 and 4.
- Removes the `wasm-feature-detect` dependency

### Fixes

- Fixes errors in edge runtimes without `ImageData`, such as the one in Next.js
- Fixes webpack and Turbopack failing to build the multithreaded code. Turbopack hung without an error.
- Uses one thread in browsers when the threads can't start, instead of failing

## @jsquash/oxipng@2.3.0

### Adds

- Better compilation with Vite Bundler. Solves issues with circular dependencies for Vite v5.1.6+.

## @jsquash/oxipng@2.2.0

### Adds

- Updates oxipng to v9.0
- Adds support to optimise raw image data directly and output as an optimised PNG. This is useful for when you have raw image data and want to optimise it without having to encode to a PNG first.

## @jsquash/oxipng@2.1.0

### Adds

- Adds Node.js ESM support
    - Updates relative imports to use file extensions
    - Adds `module` field to relevant `package.json`
    - Updates pre.js to polyfill ImageData for Node.js

## @jsquash/oxipng@2.0.0

### Breaking Changes

- Upgrades several major versions to oxipng 8.0.0

### Adds

- Adds support for `optimiseAlpha` option to control whether alpha channels are optimised or not

## @jsquash/oxipng@1.0.2

### Fixes

- Only allow multithreading when running in a WebWorker, otherwise it will throw an error

### Misc.

- Removes *.d.ts.map files from the package

## @jsquash/oxipng@1.0.1

### Fixes

- Update the rayon dynamic import path so it can be handled better by bundlers. Particularly Vite.
