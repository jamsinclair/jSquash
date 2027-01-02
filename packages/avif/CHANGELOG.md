# Changelog

## @jsquash/avif@3.1.0

### Adds

- `encode` takes plain objects with `data`, `width` and `height`, so you don't need an `ImageData`. `data` can be a `Uint8Array` or a Node.js `Buffer`.
  - Delete any `@ts-expect-error` comments above calls that pass a plain object. TypeScript reports them as unused.

### Changes

- `decode` has a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.
  - Remove any use of `colorSpace`. The new type doesn't have it.
  - Cast `data.buffer` if you need an `ArrayBuffer`, e.g. `image.data.buffer as ArrayBuffer`.
  - If you declared your own global `ImageData` type, give it only `data: Uint8ClampedArray`, `width` and `height`.

### Fixes

- Removes `null` from the TypeScript return type of `decode`. It throws an error if it can't decode the image, so you can delete your `null` checks.

## @jsquash/avif@3.0.1

### Fixes

- `encode` throws an error if the image data is too short for its width and height. It used to read past the end, so the output could contain pixels from an image you encoded earlier. This includes 10-bit and 12-bit images.

## @jsquash/avif@3.0.0

### Breaking Changes

- `init(module)` is now `init({ module })`. In Node.js and Cloudflare Workers you can delete the call. TypeScript doesn't report the old form, so check your code for it.
- If you pass your own encoder wasm, use `avif_enc_simd.wasm` instead of `avif_enc.wasm`
- Removes the `wasmBinary`, `instantiateWasm` and `mainScriptUrlOrBlob` options. Use `init({ module })`.
- The encoder's `init` no longer returns the codec module
- Removes `emscripten-types.d.ts` and `utils.js`
- Deep imports need the file extension, e.g. `@jsquash/avif/codec/enc/avif_enc.js`
- Raises the minimum versions to Chrome 93, Firefox 92, Safari 15.4 and Node.js 20

### Adds

- Loads the wasm automatically in Node.js, Deno, Bun and Cloudflare Workers
- Adds a SIMD encoder, used wherever SIMD is supported
- Adds multithreaded encoding in Node.js, Deno and Bun. Call `init({ threads: 4 })` before `encode` to turn it on.

### Changes

- Decodes about 2.2x faster with dav1d. Decoded pixels are the same as in 2.1.2.
- Encodes about 1.5x faster with SIMD. Encoded files are the same as in 2.1.2.
- Removes the `wasm-feature-detect` dependency

### Fixes

- Fixes errors in edge runtimes without `ImageData`, such as the one in Next.js
- Fixes `init` starting another set of threads in browsers each time you call it
- Fixes `next build` hanging with Turbopack when a client component imports `encode`

## @jsquash/avif@2.1.2

### Fixes

- Fixes the `Cannot find namespace 'EmscriptenWasm'` TypeScript error
- Fixes the `init` types to accept `init(module, options)` and the `wasmBinary` option
- Fixes `decode` returning `any` for 10, 12 and 16-bit images. TypeScript may now ask you to handle `null`.
- Fixes `encode` using the wrong pixels when `ImageData.data` is a view into a larger buffer
- `EmscriptenWasm` is no longer a global type. Import it from `@jsquash/avif/emscripten-types.js` instead.

## @jsquash/avif@2.1.1

### Fixes

- Fixes the type definitions for the `encode` method to work correctly with the intended bitDepths.

## @jsquash/avif@2.1.0

### Adds

- Adds support for encoding and decoding AVIF images with higher bit depths
    - 10-bit and 12-bit images are supported for encoding. Pixel data must be provided as 16-bit integers.
    - 10-bit, 12-bit and 16-bit images are supported for decoding
    - See [README](./README.md) for bit depth configuration options

- Adds easy support for lossless encoding with the `lossless` option
    - When `lossless` is set to `true`, the `quality` and `qualityAlpha` options are ignored
    - The `subsample` option is ignored when `lossless` is set to `true`

- Adds support for only providing a module option override to the `init` function directly

  **Example:**
  ```ts
  import encode, { init } from '@jsquash/avif/encode';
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

## @jsquash/avif@2.0.0

### Breaking Changes

- Upgrades libavif to v1.0.1

## @jsquash/avif@1.3.0

### Adds

- Adds ability to customise Emscripten module options, e.g. define your own `locateFile` method.

## @jsquash/avif@1.2.0

### Adds

- Adds Node.js ESM support
    - Updates relative imports to use file extensions
    - Adds `module` field to relevant `package.json`
    - Updates pre.js to polyfill ImageData for Node.js

### Misc.

- Removes *.d.ts.map files from the package

## @jsquash/avif@1.1.2

### Bug Fixes

- Stops the WebWorker module code from being instantiated when running in a Cloudflare Worker environment

## @jsquash/avif@1.1.1

### Bug Fixes

- Fixes an issue where it may not have been possible instantiate encode wasm modules manually

## @jsquash/avif@1.1.0

### Added 

- Include polyfills for Cloudflare Worker environment for easier compatibility
