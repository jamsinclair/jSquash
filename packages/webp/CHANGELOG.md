# Changelog

## @jsquash/webp@2.2.0

### Adds

- `encode` and `encodeAnimated` take plain objects with `data`, `width` and `height`, so you don't need an `ImageData`. `data` can be a `Uint8Array` or a Node.js `Buffer`.
  - TypeScript reports an error if you assign `Parameters<typeof encode>[0]` to `ImageData`, because `encode` now takes more than `ImageData`.
  - Delete any `@ts-expect-error` comments above calls that pass a plain object. TypeScript reports them as unused.

### Changes

- `decode` and `decodeAnimated` have a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.
  - Remove any use of `colorSpace`. The new type doesn't have it.
  - Cast `data.buffer` if you need an `ArrayBuffer`, e.g. `image.data.buffer as ArrayBuffer`.
  - If you declared your own global `ImageData` type, give it only `data: Uint8ClampedArray`, `width` and `height`.

## @jsquash/webp@2.1.1

### Fixes

- `encode` throws an error if the image data is too short for its width and height. It used to read past the end, so the output could contain pixels from an image you encoded earlier.

## @jsquash/webp@2.1.0

Adds animations. Thanks to [@xfalcox](https://github.com/xfalcox) for the first version.

### Adds

- `decodeAnimated` to decode every frame, with durations and the loop count
- `encodeAnimated` to encode an animation. It takes what `decodeAnimated` returns, from this package or `@jsquash/gif`.
- `isAnimated` to check for more than one frame without decoding the image

### Changes

- `decode` returns the first frame of an animation. It used to throw an error.
- The decoder is 4KB larger when compressed. `encodeAnimated` has its own Wasm file, so the encoder that `encode` uses is the same as before.
- In Cloudflare Workers, `@jsquash/webp` now adds a third Wasm file to your Worker, about 200KB compressed. Import from `@jsquash/webp/encode` or `@jsquash/webp/decode` to leave it out.

## @jsquash/webp@2.0.0

### Breaking Changes

- `init(module)` is now `init({ module })`. In Node.js and Cloudflare Workers you can delete the call. TypeScript doesn't report the old form, so check your code for it.

  ```js
  // Before
  await init(wasmModule);
  await init(null, { locateFile });
  // After
  await init({ module: wasmModule });
  await init({ locateFile });
  ```
- Removes the `wasmBinary`, `instantiateWasm` and `mainScriptUrlOrBlob` options. Use `init({ module })`.
- `init({ module })` takes the SIMD build in every environment. If you pass your own encoder Wasm, compile `webp_enc_simd.wasm`, not `webp_enc.wasm`.
- The encoder's `init` no longer returns the codec module.
- Deep imports need the file extension, e.g. `@jsquash/webp/codec/enc/webp_enc_simd.js`
- Removes `emscripten-types.d.ts` and `utils.js`. The codec's own JS files no longer have types for Emscripten's other options and helpers.
- Requires Node.js 20 or later

### Adds

- Loads the Wasm automatically in Node.js, Deno, Bun and Cloudflare Workers

### Changes

- Removes the `wasm-feature-detect` dependency. The browser build checks for SIMD support itself.
- Removes the `import.meta.url` and `self.location` shims from the codec JS. The Wasm files are unchanged.

### Fixes

- Fixes errors in edge runtimes without `ImageData`, such as the one in Next.js
- `init` options are no longer ignored when `encode` runs before `init` finishes

## @jsquash/webp@1.6.0

### Adds

- Adds `qmin` and `qmax` encode options to limit the quality range. TypeScript users who build a full `EncodeOptions` object need to add both.

### Changes

- Updates libwebp from a 2020 snapshot to v1.6.0. This includes the security fixes for CVE-2023-4863 and CVE-2023-1999.
- Raises the minimum browser versions to Chrome 85, Firefox 79 and Safari 15
- Lossless and `use_sharp_yuv` images may differ in size from previous versions
- The module returned by the encoder's `init` no longer has `HEAPU8` and the other `HEAP*` properties

## @jsquash/webp@1.5.1

### Fixes

- Fixes the `Cannot find namespace 'EmscriptenWasm'` TypeScript error
- Fixes the `init` types to accept `init(module, options)` and the `wasmBinary` option
- `EmscriptenWasm` is no longer a global type. Import it from `@jsquash/webp/emscripten-types.js` instead.

## @jsquash/webp@1.5.0

### Adds

- Adds support for only providing a module option override to the `init` function directly

  **Example:**
  ```ts
  import encode, { init } from '@jsquash/webp/encode';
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

## @jsquash/webp@1.4.0

### Adds

- Adds ability to customise Emscripten module options, e.g. define your own `locateFile` method.

## @jsquash/webp@1.3.0

### Adds

- Adds Node.js ESM support
    - Updates relative imports to use file extensions
    - Adds `module` field to relevant `package.json`
    - Updates pre.js to polyfill ImageData for Node.js

### Misc.

- Removes *.d.ts.map files from the package

## @jsquash/webp@1.2.0

### Added 

- Include polyfills for Cloudflare Worker environment for easier compatibility
