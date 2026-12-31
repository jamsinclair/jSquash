# Changelog

## @jsquash/oxipng@3.0.0

### Breaking Changes

- Raises the minimum browser versions to Chrome 96, Firefox 79 and Safari 15. The Wasm uses reference types and bulk memory.
- Optimised files no longer keep C2PA manifests (`caBX` chunks) or `iDOT` chunks. Any edit already invalidates them.

### Changes

- Upgrades oxipng to v10.2.1. Without multithreading, it optimises about 1.3x faster at the default level and about 2x faster at levels 3 and 4.
- Removes the `wasm-feature-detect` dependency

## @jsquash/oxipng@2.3.0

### Adds

- Better compilation with Vite Bundler. Solves issues with circular dependencies for Vite v5.1.6+.

## @jsquash/oxipng@2.2.0

### Adds

- Updates oxipng to v9.0
- Adds support to optimise raw image data directly and output as an optimised PNG. This is useful for when you have raw image data and want to optimise it without having to encode to a PNG first.

## @jsquash/oxipng@2.1.0

### Adds

- Adds Node.js ESM support
    - Updates relative imports to use file extensions
    - Adds `module` field to relevant `package.json`
    - Updates pre.js to polyfill ImageData for Node.js

## @jsquash/oxipng@2.0.0

### Breaking Changes

- Upgrades several major versions to oxipng 8.0.0

### Adds

- Adds support for `optimiseAlpha` option to control whether alpha channels are optimised or not

## @jsquash/oxipng@1.0.2

### Fixes

- Only allow multithreading when running in a WebWorker, otherwise it will throw an error

### Misc.

- Removes *.d.ts.map files from the package

## @jsquash/oxipng@1.0.1

### Fixes

- Update the rayon dynamic import path so it can be handled better by bundlers. Particularly Vite.
