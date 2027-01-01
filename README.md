# jSquash 🥝

> Collection of WebAssembly image codecs for browsers and JavaScript servers, derived from the [Squoosh App](https://github.com/GoogleChromeLabs/squoosh)

The aim of this library is to provide an easy experience to encode, decode and modify images with the tools you know and love from Squoosh.

The name jSquash combines jQuery and Squoosh, because browser support is the focus of these packages.

If you only need Node.js, look at [Sharp](https://github.com/lovell/sharp) too. It uses native code instead of WebAssembly.

## Works without setup

You can use the latest version of each package as is in:

- Browsers and Web Workers
- Node.js 20+, Deno and Bun
- Cloudflare Workers

Import a function and call it. You no longer need to call `init` or point to a `.wasm` file, because jSquash loads the Wasm on first use. If you bundle your server with esbuild, Rollup or Vite SSR, [keep the packages external](#usage-in-nodejs).

```js
import { decode } from '@jsquash/jpeg';
import { encode } from '@jsquash/webp';

const imageData = await decode(jpegBuffer);
const webpBuffer = await encode(imageData);
```

## Differences with Squoosh

- You can install each codec as its own npm package
- The packages run on servers and in Web Workers, as well as on web pages
- The packages run in environments that block code evaluation, such as Cloudflare Workers

## Packages

- [@jSquash/avif](/packages/avif) - An encoder and decoder for AVIF images using the [libavif](https://github.com/AOMediaCodec/libavif) library
- [@jSquash/gif](/packages/gif) - An encoder and decoder for GIF images and animations using the [rust GIF crate](https://docs.rs/gif/0.14.2/gif/)
- [@jSquash/heic](/packages/heic) - A decoder for HEIC images, such as iPhone photos, using the [libheif](https://github.com/strukturag/libheif) and [libde265](https://github.com/strukturag/libde265) libraries
- [@jSquash/jpeg](/packages/jpeg) - An encoder and decoder for JPEG images using the [MozJPEG](https://github.com/mozilla/mozjpeg) library
- [@jSquash/jxl](/packages/jxl) - An encoder and decoder for JPEG XL images using the [libjxl](https://github.com/libjxl/libjxl) library
- [@jSquash/jxr](/packages/jxr) - A decoder for JPEG XR images, such as Windows HDR screenshots, using [a maintained fork of jxrlib](https://github.com/mircomir/jxrlib)
- [@jSquash/oxipng](/packages/oxipng) - A PNG image optimiser using [Oxipng](https://github.com/shssoichiro/oxipng)
- [@jSquash/png](/packages/png) - An encoder and decoder for PNG images using the [rust PNG crate](https://docs.rs/png/0.18.1/png/)
- [@jSquash/qoi](/packages/qoi) - An encoder and decoder for the "Quite Ok Image Format" using the [official library](https://github.com/phoboslab/qoi)
- [@jSquash/resize](/packages/resize) - An image resizer using the Rust [resize](https://github.com/PistonDevelopers/resize), [hqx](https://github.com/CryZe/wasmboy-rs/tree/master/hqx) and [magic-kernel](https://github.com/SevInf/magic-kernel-rust) libraries. Supports both downscaling and upscaling.
- [@jSquash/webp](/packages/webp) - An encoder and decoder for WebP images and animations using [libwebp](https://github.com/webmproject/libwebp)
- ...more to come

⚠️ All packages are ES modules. If your build environment still relies on CommonJS, you may need to transpile them.

## Usage in the Browser

The easiest way to get started is to import the packages from the esm.sh CDN.

```js
import { decode } from "https://esm.sh/@jsquash/jpeg";
import { encode } from "https://esm.sh/@jsquash/webp";

const imageResponse = await fetch("https://picsum.photos/200/300.jpg");
const imageData = await decode(await imageResponse.arrayBuffer());
const webpImageBuffer = await encode(imageData);
```

To target a specific version, you can use the `@version` syntax.

```js
import { encode } from "https://esm.sh/@jsquash/webp@2.0.0";
```

Check out the [with CDN](/examples/with-cdn) example for a working demo.

## Usage in Node.js

```js
import { readFile, writeFile } from 'node:fs/promises';
import { decode } from '@jsquash/jpeg';
import { encode } from '@jsquash/webp';

const imageData = await decode(await readFile('example.jpg'));
const webpBuffer = await encode(imageData);
await writeFile('example.webp', new Uint8Array(webpBuffer));
```

The same code runs in Deno and Bun. Deno needs `--allow-read` to load the Wasm, and `--allow-write` to save the file.

If you bundle your server with esbuild, Rollup or Vite SSR, keep the jSquash packages external. If you can't, pass the Wasm to `init({ module })`. Each package's README names the files.

Check out the [with Node.js](/examples/with-node) example for a working demo.

## Usage in Cloudflare Workers

Wrangler bundles the Wasm when it builds your Worker. Import from `/encode` or `/decode` to leave out the Wasm you don't use.

```js
import decode from '@jsquash/jpeg/decode';
import encode from '@jsquash/webp/encode';

export default {
  async fetch(request) {
    const imageData = await decode(await request.arrayBuffer());
    const webpBuffer = await encode(imageData);
    return new Response(webpBuffer, { headers: { 'Content-Type': 'image/webp' } });
  },
};
```

These examples convert images to WebP as you request them:
- [Cloudflare Worker (ES Module Format)](/examples/cloudflare-worker-esm-format)
- [Cloudflare Worker (Legacy Service Worker Format)](/examples/cloudflare-worker)

## Multithreading

`@jsquash/avif`, `@jsquash/jxl` and `@jsquash/oxipng` can use several threads. The other packages use one.

- **Browsers** need a Web Worker and cross-origin isolation headers. `@jsquash/jxl` uses one thread in Safari.
- **Node.js, Deno and Bun** use one thread until you call `init({ threads: 4 })`.
- **Cloudflare Workers** use one thread.

See the setup steps for [avif](/packages/avif#activate-multithreading), [jxl](/packages/jxl#activate-multithreading) and [oxipng](/packages/oxipng#activate-multithreading).

## Other Examples

- [Web App that runs the image codecs in Web Workers](/examples/web-workers)
- [Web App using image codecs bundled with Rollup](/examples/with-rollup)
- [Web App using image codecs bundled with Vite](/examples/with-vite)
- [Web App using image codecs bundled with Webpack](/examples/with-webpack)
- [Deno script that converts images from the file system](/examples/with-deno)
- [Web page that converts a GIF to WebP and keeps the animation](/examples/gif-to-webp)
- [Web page that plays a GIF and shows its frames](/examples/gif-decode)

## Who uses jSquash

- [Discourse](https://github.com/discourse/discourse) - Optimises images in your browser before upload, using its own [fork of jSquash](https://github.com/discourse/jSquash)
- [Jimp](https://github.com/jimp-dev/jimp) - Offers WebAssembly plugins for AVIF, JPEG, JPEG XL, PNG and WebP
- [WordPress Studio](https://github.com/Automattic/studio) - Reads and writes JPEG, PNG and WebP images in Automattic's local WordPress app
- [Kimi Code](https://github.com/MoonshotAI/kimi-code) - Decodes WebP images for Moonshot AI's coding agent
- [GBrain](https://github.com/garrytan/gbrain) - Decodes AVIF and encodes PNG images for Garry Tan's AI agent memory tool
- [Decap CMS](https://github.com/decaporg/decap-cms) - Converts images to WebP
- [Publii](https://github.com/GetPublii/Publii) - Reads and writes AVIF and WebP images for static sites
- [miniPaint](https://github.com/viliusle/miniPaint) - Saves AVIF images in browsers without an AVIF encoder
- [Sveltia CMS](https://github.com/sveltia/sveltia-cms) - Converts images to WebP in browsers without a WebP encoder
- [Buzz](https://github.com/block/buzz-app) - Encodes WebP images for messages in Block's team chat app
- [AgentCore chat sample](https://github.com/aws-samples/sample-multi-agent-orchestration-chat-on-agentcore) - Decodes WebP images in an AWS demo of multi-agent chat

## Known Issues

### Issues with Vite and Vue build environments

This may present itself as any of the following errors:
- `TypeError: Failed to construct 'URL': Invalid URL`
- `RuntimeError: Aborted(both async and sync fetching of the wasm failed). Build with -sASSERTIONS for more info.`
- Other console errors could also be related to this issue

As a workaround, update your `vite.config.js` file with the `optimizeDeps` property. Put the affected package names in the `exclude` array. Vite's dependency optimizer seems to cause issues with the Wasm modules.

```js
import { defineConfig } from 'vite'

export default defineConfig({
  optimizeDeps: {
    exclude: ["@jsquash/png"]
  }
})
```

### Issues with Vite 7 and Web Workers

If you import `@jsquash/avif`, `@jsquash/jxl`, `@jsquash/oxipng` or `@jsquash/webp` in your own Web Worker, the build fails with this error:

```
Invalid value "iife" for option "worker.format" - UMD and IIFE output formats are not supported for code-splitting builds.
```

Set the worker format to `es` in your `vite.config.js` file:

```js
import { defineConfig } from 'vite'

export default defineConfig({
  worker: {
    format: 'es'
  }
})
```

Vite 8 builds these packages without it.

### Issues with Nuxt build environments

This may present itself as a `Cannot find module` error. This is likely because Nuxt is anticipating third party modules to be in the CommonJS format.

Setting the following Nuxt config with the jSquash packages that your app uses seems to resolve it.

```js
export default defineNuxtConfig({
  build: {
    transpile: ["@jsquash/png"],
  },
  vite: {
    optimizeDeps: {
      exclude: ["@jsquash/png"],
    },
  },
});
```

### Issues with Nuxt/Vite and nested Web Workers

There is a known Vite bug breaking production code compilation when using a worker that references another worker, see [issue #19](https://github.com/jamsinclair/jSquash/issues/19) for more information.

```
Unexpected early exit. This happens when Promises returned by plugins cannot resolve. Unfinished hook action(s) on exit:
```

In the meantime, you can install special builds that don't use workers to work around this issue:
- [@jsquash/avif@1.1.2-single-thread-only](https://www.npmjs.com/package/@jsquash/avif/v/1.1.2-single-thread-only)
- [@jsquash/jxl@1.0.2-single-thread-only](https://www.npmjs.com/package/@jsquash/jxl/v/1.0.2-single-thread-only)
- [@jsquash/oxipng@1.0.1-single-thread-only](https://www.npmjs.com/package/@jsquash/oxipng/v/1.0.1-single-thread-only)
