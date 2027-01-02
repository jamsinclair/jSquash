# Changelog

## @jsquash/gif@1.1.0

### Adds

- `encode` and `encodeAnimated` take plain objects with `data`, `width` and `height`, so you don't need an `ImageData`. `data` can be a `Uint8Array` or a Node.js `Buffer`.
  - TypeScript reports an error if you assign `Parameters<typeof encode>[0]` to `ImageData`, because `encode` now takes more than `ImageData`.
  - Delete any `@ts-expect-error` comments above calls that pass a plain object. TypeScript reports them as unused.

### Changes

- `decode` and `decodeAnimated` have a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.
  - Remove any use of `colorSpace`. The new type doesn't have it.
  - Cast `data.buffer` if you need an `ArrayBuffer`, e.g. `image.data.buffer as ArrayBuffer`.
  - If you declared your own global `ImageData` type, give it only `data: Uint8ClampedArray`, `width` and `height`.

## @jsquash/gif@1.0.1

### Changes

- `encode` throws a clearer error if the image data is too short for its width and height

## @jsquash/gif@1.0.0

First release. Thanks to [@xfalcox](https://github.com/xfalcox) for writing the decoder.

### Adds

- `decode` and `encode` for still images
- `decodeAnimated` and `encodeAnimated` for animations
- `maxPixels` to change the largest image you can decode. The default is 12.5 megapixels.
- `isAnimated` to check for more than one frame without decoding the image
