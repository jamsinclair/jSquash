# Changelog

## @jsquash/qoi@2.1.0

### Adds

- `encode` takes plain objects with `data`, `width` and `height`, so you don't need an `ImageData`. `data` can be a `Uint8Array` or a Node.js `Buffer`.
  - TypeScript reports an error if you assign `Parameters<typeof encode>[0]` to `ImageData`, because `encode` now takes more than `ImageData`.
  - Delete any `@ts-expect-error` comments above calls that pass a plain object. TypeScript reports them as unused.

### Changes

- `decode` has a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.
  - Remove any use of `colorSpace`. The new type doesn't have it.
  - Cast `data.buffer` if you need an `ArrayBuffer`, e.g. `image.data.buffer as ArrayBuffer`.
  - If you declared your own global `ImageData` type, give it only `data: Uint8ClampedArray`, `width` and `height`.

## @jsquash/qoi@2.0.1

### Fixes

- `encode` throws an error if the image data is too short for its width and height. It used to read past the end, so the output could contain pixels from an image you encoded earlier.

## @jsquash/qoi@2.0.0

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
- Deep imports need the file extension, e.g. `@jsquash/qoi/codec/enc/qoi_enc.js`
- Removes `emscripten-types.d.ts` and `utils.js`. The codec's own JS files no longer have types for Emscripten's other options and helpers.
- Raises the minimum versions to Chrome 93, Firefox 92, Safari 15.4 and Node.js 20

### Adds

- Loads the Wasm automatically in Node.js, Deno, Bun and Cloudflare Workers

### Changes

- Builds the codec with Emscripten 7.0.5. Encoded files and decoded pixels are the same as in 1.1.1.

### Fixes

- Fixes errors in edge runtimes without `ImageData`, such as the one in Next.js
- `decode` throws `Decoding error` for an empty file or bytes that aren't QOI. Before, an empty file decoded to a 0x0 image, and other bad bytes threw a `RangeError`.
- `encode` throws `Encoding error.` when the encoder fails. Before, it threw a `TypeError`.

## @jsquash/qoi@1.1.1

### Fixes

- Fixes the `Cannot find namespace 'EmscriptenWasm'` TypeScript error
- Fixes the `init` types to accept `init(module, options)` and the `wasmBinary` option
- `EmscriptenWasm` is no longer a global type. Import it from `@jsquash/qoi/emscripten-types.js` instead.

## @jsquash/qoi@1.1.0

### Adds

- Adds support for only providing a module option override to the `init` function directly

  **Example:**
  ```ts
  import encode, { init } from '@jsquash/qoi/encode';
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

## @jsquash/qoi@1.0.0

### Adds

- Initial release of the QOI codec
