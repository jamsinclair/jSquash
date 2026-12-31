export const repo = 'https://github.com/jamsinclair/jSquash';

export const packages = [
  { name: 'avif', summary: 'Encode and decode AVIF with libavif' },
  { name: 'jpeg', summary: 'Encode and decode JPEG with MozJPEG' },
  { name: 'jxl', summary: 'Encode and decode JPEG XL with libjxl' },
  { name: 'webp', summary: 'Encode and decode WebP with libwebp' },
  { name: 'png', summary: 'Encode and decode PNG with the Rust png crate' },
  { name: 'oxipng', summary: 'Optimise PNG files with Oxipng, without losing quality' },
  { name: 'qoi', summary: 'Encode and decode QOI, the Quite OK Image format' },
  { name: 'resize', summary: 'Scale images up or down with Lanczos, hqx or Magic Kernel' },
].map(({ name, summary }) => ({
  id: `@jsquash/${name}`,
  summary,
  docs: `${repo}/tree/main/packages/${name}`,
  npm: `https://www.npmjs.com/package/@jsquash/${name}`,
}));

const example = (name) => `${repo}/tree/main/examples/${name}`;

export const runtimes = [
  {
    name: 'Browsers and Web Workers',
    summary: 'jSquash targets browsers first. Use a Web Worker for large images so your page stays responsive.',
    links: [
      ['CDN', example('with-cdn')],
      ['Web Worker', example('web-workers')],
    ],
  },
  {
    name: 'Bundlers',
    summary: 'The packages are ES modules. The examples show how to set up each tool.',
    links: [
      ['Vite', example('with-vite')],
      ['Rollup', example('with-rollup')],
      ['Webpack', example('with-webpack')],
    ],
  },
  {
    name: 'Cloudflare Workers',
    summary: "The codecs don't use eval, so you can run them in a Cloudflare Worker.",
    links: [
      ['ES module', example('cloudflare-worker-esm-format')],
      ['Service worker', example('cloudflare-worker')],
    ],
  },
  {
    name: 'Node.js and Deno',
    summary: 'You can use the same packages on a server. If you only need Node.js, look at Sharp too.',
    links: [
      ['Node.js', example('with-node')],
      ['Deno', example('with-deno')],
    ],
  },
];
