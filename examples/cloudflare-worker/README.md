# Cloudflare Worker Example (Service Worker Format)

For this example, we will be using the [Cloudflare Worker](https://workers.cloudflare.com/) platform to upgrade images to WebP.

The example uses the legacy "Service Worker Format" which is still supported by Cloudflare Workers.

We can use the latest Wrangler CLI to run the example locally and deploy it to Cloudflare Workers.

## Running the example locally

This example installs the jSquash packages from this repo, so build them first.

1. Run `pnpm install` and `pnpm run build` in the root of the repo
2. Run `npm install` in this folder
3. Run `npm run start` to start the development server

## Usage of jSquash packages in Cloudflare Worker

Import a function and call it. Wrangler bundles the Wasm when it builds the Worker, and the Wasm loads on first use.

```js
import decode from '@jsquash/jpeg/decode';

async function handleRequest() {
  const response = await fetch('https://example.com/image.jpeg');
  const imageData = await decode(await response.arrayBuffer());
  return new Response(`${imageData.width}x${imageData.height}`);
}

addEventListener('fetch', (event) => {
  event.respondWith(handleRequest());
});
```

Import from `/encode` or `/decode` to leave out the Wasm you don't use.
