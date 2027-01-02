# Changelog

## @jsquash/heic@1.1.0

### Changes

- `decode` has a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.
  - Remove any use of `colorSpace`. The new type doesn't have it.
  - Cast `data.buffer` if you need an `ArrayBuffer`, e.g. `image.data.buffer as ArrayBuffer`.
  - If you declared your own global `ImageData` type, give it only `data: Uint8ClampedArray`, `width` and `height`.

## @jsquash/heic@1.0.0

### Adds

- Initial release of the HEIC decoder, using libheif 1.23.7 and libde265 1.1.3. Thanks [@xfalcox](https://github.com/xfalcox)!
