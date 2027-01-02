# Changelog

## @jsquash/png@4.1.0

### Adds

- `encode` takes plain objects with `data`, `width` and `height`, so you don't need an `ImageData`. `data` can be a `Uint8Array` or a Node.js `Buffer`.
  - TypeScript reports an error if you assign `Parameters<typeof encode>[0]` to `ImageData`, because `encode` now takes more than `ImageData`.
  - Delete any `@ts-expect-error` comments above calls that pass a plain object. TypeScript reports them as unused.

### Changes

- `decode` has a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.
  - Remove any use of `colorSpace`. The new type doesn't have it.
  - Cast `data.buffer` if you need an `ArrayBuffer`, e.g. `image.data.buffer as ArrayBuffer`.
  - If you declared your own global `ImageData` type, give it only `data: Uint8ClampedArray`, `width` and `height`.

## @jsquash/png@4.0.1

### Changes

- `encode` throws a clearer error if the image data is too short for its width and height

## @jsquash/png@4.0.0

### Breaking Changes

- `init(module)` is now `init({ module })`. In Node.js and Cloudflare Workers you can delete the call. TypeScript doesn't report the old form, so check your code for it. The old form throws a `TypeError` that names `init({ module })`.
- `init` no longer returns the codec's Wasm exports
- `decode` with `bitDepth: 16` returns a plain object, without a `free()` method
- Deep imports need the file extension, e.g. `@jsquash/png/codec/pkg/squoosh_png.js`
- Raises the minimum versions to Chrome 96, Firefox 79, Safari 15 and Node.js 20

### Adds

- Loads the Wasm automatically in Node.js, Deno, Bun and Cloudflare Workers

### Fixes

- Fixes errors in edge runtimes without `ImageData`, such as the one in Next.js
- Fixes 16-bit pixels from `decode` disappearing after you decode another image
- Fixes a memory leak when decoding to 16-bit

### Changes

- Upgrades the png crate to 0.18.1. File sizes change, and pixels stay the same.
- Encodes with `Fastest` compression. The 0.18 default is much slower.
- Builds the codecs with Rust 1.101

## @jsquash/png@3.1.2

### Fixes

- Fixes swapped bytes in 16-bit PNGs (Fixes [#117](https://github.com/jamsinclair/jSquash/issues/117))
    - Re-encode any PNGs you created with `bitDepth: 16` in 3.1.0 or 3.1.1
    - Remove your workaround if you swap the bytes before calling `encode`
- Fixes the error `encode` threw for 16-bit data from `decode` or a `Uint16Array` subarray
- Fixes the error `encode` threw for 8-bit data from a `Uint8Array` or `Uint8ClampedArray` subarray

## @jsquash/png@3.1.1

### Fixes

- Fixes the type definitions for the `encode` and `decode` methods to work correctly with the intended bitDepths.

## @jsquash/png@3.1.0

### Added

- Added `bitDepth` option to `decode` method to allow decoding of 16-bit PNGs to their 16-bit RGBA values
- Added `encode` method to allow encoding of 16-bit RGBA image data
    - A Uint16Array is required for the pixel data when `bitDepth` is set to 16

## @jsquash/png@3.0.1

### Fixes

- Fixes the decoding of PNG images using non-rgba color types.

## @jsquash/png@3.0.0

### Breaking Changes

- `encode` method now returns an `ArrayBuffer` which matches the return type of other jSquash `encode` methods
- Ignores checksum errors. Allows images with invalid header chunks to be decoded (Fixes [#44](https://github.com/jamsinclair/jSquash/issues/44))
- Upgrades codec to image-png 0.17.10 (increases wasm file size by 54KB)
- Codec wasm and js files moved to /codec/pkg dir (due to addition of Rust source)
    - If you are accessing the wasm file by path you'll need to update your paths to reference `node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm`. It's now nested in the `pkg` dir.

## @jsquash/png@2.2.0

### Adds

- Adds Node.js ESM support
    - Updates relative imports to use file extensions
    - Adds `module` field to relevant `package.json`
    - Updates pre.js to polyfill ImageData for Node.js

### Misc.

- Removes *.d.ts.map files from the package

## @jsquash/png@2.1.4

### Fixes

- Removes unused wasm-feature-detect dependency

## @jsquash/png@2.1.2

Re-release of 2.1.1 with correct dist files
### Fixes

- Check for caches object on `globalThis` before using it

## @jsquash/png@2.1.1

### Fixes

- Check for caches object on `globalThis` before using it

## @jsquash/png@2.1.0

### Added

- Include polyfills for Cloudflare Worker environment for easier compatibility
