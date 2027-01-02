# Changelog

## @jsquash/resize@3.1.0

### Adds

- `resize` takes plain objects with `data`, `width` and `height`, so you don't need an `ImageData`. `data` can be a `Uint8Array` or a Node.js `Buffer`.
  - TypeScript reports an error if you assign `Parameters<typeof resize>[0]` to `ImageData`, because `resize` now takes more than `ImageData`.
  - Delete any `@ts-expect-error` comments above calls that pass a plain object. TypeScript reports them as unused.

### Changes

- `resize` has a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.
  - Remove any use of `colorSpace`. The new type doesn't have it.
  - Cast `data.buffer` if you need an `ArrayBuffer`, e.g. `image.data.buffer as ArrayBuffer`.
  - If you declared your own global `ImageData` type, give it only `data: Uint8ClampedArray`, `width` and `height`.

## @jsquash/resize@3.0.1

### Changes

- `resize` throws a clearer error if the image data is too short for its width and height

## @jsquash/resize@3.0.0

### Breaking Changes

- `initResize`, `initHqx` and `initMagicKernel` take an options object. Replace `initResize(module)` with `initResize({ module })`. In Node.js and Cloudflare Workers you can delete the calls. TypeScript doesn't report the old form, so check your code for it.
- The `init` functions no longer return the Wasm exports.
- Deep imports need the file extension, e.g. `@jsquash/resize/lib/hqx/pkg/squooshhqx.js`.
- `resize` throws if the width or height is 0, except with the magic kernel methods, which haven't changed.
- Raises the minimum versions to Chrome 96, Firefox 79, Safari 15 and Node.js 20.

### Adds

- Loads the Wasm automatically in Node.js, Deno, Bun and Cloudflare Workers.

### Changes

- Upgrades the resize crate to 0.8.9. Upscaling is 6 to 8% faster with the default options. A few pixel values may differ by 1.

### Fixes

- Fixes errors in edge runtimes without `ImageData`, such as the one in Next.js

## @jsquash/resize@2.1.2

### Fixes

- Updates magic-kernel rust dependency to v0.2.0, which applies the [December 2026 upscaling fix](https://johncostella.com/magic/#enlarge). Sharpening now always runs after the resize. Images upscaled with `magicKernelSharp2013` and `magicKernelSharp2021` will have less ringing and look softer than before.
- Fixes `magicKernelSharp2013` and `magicKernelSharp2021` applying filters in the wrong order when only the height was reduced.
- Fixes magic kernel methods truncating pixel values instead of rounding. Flat colours could come out one level too dark and opaque images could end up with alpha values of 254.
- Fixes `fitMethod: 'contain'` overwriting the pixels of the `ImageData` passed to `resize`.
- Fixes `fitMethod: 'contain'` cropping the wrong region when used with the `hqx` method. The output of this combination will change.
- Fixes the wrong pixels being read, or an error being thrown, when `ImageData.data` is a view into a larger buffer.
- Magic kernel methods no longer load the resize wasm module. If you only use these methods, you only need to call `initMagicKernel`.

## @jsquash/resize@2.1.1

### Fixes

- Updates magic-kernel rust dependency to version that includes a fix to ensure filters are applied in correct order on resize.

## @jsquash/resize@2.1.0

### Adds

- Adds initial Magic Kernel resizing method support ([Using the Rust library](https://github.com/SevInf/magic-kernel-rust))
    - `magicKernel` - The original Magic Kernel algorithm
    - `magicKernelSharp2013` - A sharpened version of the Magic Kernel algorithm
    - `magicKernelSharp2021` - A further sharpened version of the Magic Kernel algorithm

## @jsquash/resize@2.0.0

### Breaking Changes

- Moves compiled wasm and js files to the 'lib/*/pkg' directory. If you were using the wasm file directly you will need to update your paths to reference the following
    - `node_modules/@jsquash/resize/lib/hqx/pkg/squooshhqx_bg.wasm`
    - `node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm`

### Fixes

- Fixes memory leak caused by a bug with wee_alloc

## @jsquash/resize@1.1.1

### Fixes

- Add same ImageData polyfill and tweaks to better support Cloudflare Workers and Node.js 

### Misc

- Ensures license is properly included in the package

## @jsquash/resize@1.1.0

### Adds

- Adds Node.js ESM support

### Misc.

- Removes *.d.ts.map files from the package
