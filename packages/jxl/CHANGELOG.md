# Changelog

## @jsquash/jxl@2.1.0

### Adds

- `encode` takes plain objects with `data`, `width` and `height`, so you don't need an `ImageData`. `data` can be a `Uint8Array` or a Node.js `Buffer`.
  - TypeScript reports an error if you assign `Parameters<typeof encode>[0]` to `ImageData`, because `encode` now takes more than `ImageData`.
  - Delete any `@ts-expect-error` comments above calls that pass a plain object. TypeScript reports them as unused.

### Changes

- `decode` has a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.
  - Remove any use of `colorSpace`. The new type doesn't have it.
  - Cast `data.buffer` if you need an `ArrayBuffer`, e.g. `image.data.buffer as ArrayBuffer`.
  - If you declared your own global `ImageData` type, give it only `data: Uint8ClampedArray`, `width` and `height`.

## @jsquash/jxl@2.0.1

### Changes

- `encode` throws a clearer error if the image data is too short for its width and height

## @jsquash/jxl@2.0.0

### Breaking Changes

- `init(module)` is now `init({ module })`. In Node.js and Cloudflare Workers you can delete the call. TypeScript doesn't report the old form, so check your code for it.
- If you pass your own wasm, use `jxl_enc_simd.wasm` and `jxl_dec_simd.wasm`, even in browsers with threads
- Removes the `wasmBinary`, `instantiateWasm` and `mainScriptUrlOrBlob` options. Use `init({ module })`.
- `init` no longer returns the codec module
- Encoded files differ from 1.x at the same settings. `lossyModular` gives smaller files at lower quality, `lossyPalette` gives larger files at higher quality, and `quality` below 30 uses libjxl's new scale.
- `encode` uses one thread in Safari, because threads crashed pages in our tests with WebKit 27.2
- Removes the `jxl_enc_mt` build, `emscripten-types.d.ts` and `utils.js`
- Deep imports need the file extension, e.g. `@jsquash/jxl/codec/enc/jxl_enc_simd.js`
- Raises the minimum versions to Chrome 93, Firefox 92, Safari 15.4 and Node.js 20

### Adds

- Loads the wasm automatically in Node.js, Deno, Bun and Cloudflare Workers
- Adds SIMD builds of the encoder and decoder, used wherever SIMD is supported
- Adds multithreaded encoding in Node.js, Deno and Bun. Call `init({ threads: 4 })` before `encode` to turn it on.

### Changes

- Upgrades libjxl from a January 2022 commit to v0.13.0, with fixes for CVE-2024-11403, CVE-2024-11498, CVE-2025-12474, CVE-2026-1837 and CVE-2026-111497
- With SIMD, encodes and decodes lossy images about 2.4x faster on one thread
- The encoder's wasm grows from 388 KB to about 710 KB with brotli. The decoder's shrinks from 232 KB to 150 KB.
- Keeps alpha lossless in lossy images
- Removes the `wasm-feature-detect` dependency

### Fixes

- Fixes errors in edge runtimes without `ImageData`, such as the one in Next.js
- Fixes `init` starting another set of threads in browsers each time you call it

## @jsquash/jxl@1.3.1

### Fixes

- Fixes the `Cannot find namespace 'EmscriptenWasm'` TypeScript error
- Fixes the `init` types to accept `init(module, options)` and the `wasmBinary` option
- `EmscriptenWasm` is no longer a global type. Import it from `@jsquash/jxl/emscripten-types.js` instead.

## @jsquash/jxl@1.3.0

### Adds

- Adds a convenience option to set lossless encoding (`encode(imageData, { lossless: true })`)

## @jsquash/jxl@1.2.0

### Adds
- Adds support for only providing a module option override to the `init` function directly

  **Example:**
  ```ts
  import encode, { init } from '@jsquash/jxl/encode';
  await init({
    locateFile: (path) => {
        const remoteLocation = 'https://cdn.mydomain.com/wasm';
        return remoteLocation + path;
    }
  });
  const buffer = await encode(/* image data */);
  ```

### Fixes

- Updates `locateFile` emscripten module option type to support prefix parameter.

## @jsquash/jxl@1.1.0

### Adds

- Adds Node.js ESM support
    - Updates relative imports to use file extensions
    - Adds `module` field to relevant `package.json`
    - Updates pre.js to polyfill ImageData for Node.js
- Correctly exports init method from encode module

### Misc.

- Removes *.d.ts.map files from the package

## @jsquash/jxl@1.0.3

### Fixes

- Add missing `wasm-feature-detect` dependency

## @jsquash/jxl@1.0.2

### Fixes

- Stops the WebWorker module code from being instantiated when running in a Cloudflare Worker environment

## @jsquash/jxl@1.0.1

### Fixes

- Removed check threads util method that would have prevented threads not working outside of a worker context. That util was specific to the Squoosh app use case.

## @jsquash/jxl@1.0.0

Initial Release.
