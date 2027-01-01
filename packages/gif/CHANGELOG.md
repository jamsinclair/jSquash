# Changelog

## @jsquash/gif@1.0.0

First release. Thanks to [@xfalcox](https://github.com/xfalcox) for writing the decoder.

### Adds

- `decode` and `encode` for still images
- `decodeAnimated` and `encodeAnimated` for animations
- `maxPixels` to change the largest image you can decode. The default is 12.5 megapixels.
- `isAnimated` to check for more than one frame without decoding the image
