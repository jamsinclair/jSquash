# Changelog

## @jsquash/jxr@1.1.0

### Changes

- `decode` has a return type in TypeScript projects without the DOM types, such as Cloudflare Workers. It was `any` before, so you may see new type errors. Projects with the DOM types still get `ImageData`.

## @jsquash/jxr@1.0.0

### Adds

- Initial release of the JPEG XR decoder, using a maintained fork of jxrlib, version 1.5.0. Thanks [@xfalcox](https://github.com/xfalcox)!
