export const repo = 'https://github.com/jamsinclair/jSquash';

export const author = {
  '@type': 'Person',
  '@id': 'https://getjsquash.netlify.app/#author',
  name: 'Jamie Sinclair',
  url: 'https://github.com/jamsinclair',
};

export const licenses = {
  apache: 'https://www.apache.org/licenses/LICENSE-2.0',
  bsd: 'https://opensource.org/license/bsd-2-clause',
  lgpl: 'https://www.gnu.org/licenses/lgpl-3.0.html',
};

const { apache, bsd, lgpl } = licenses;

export const packages = [
  { name: 'avif', summary: 'Encode and decode AVIF with libavif' },
  { name: 'jpeg', summary: 'Encode and decode JPEG with MozJPEG, or shrink a JPEG without losing quality' },
  { name: 'jxl', summary: 'Encode and decode JPEG XL with libjxl' },
  { name: 'webp', summary: 'Encode and decode WebP images and animations with libwebp' },
  { name: 'gif', summary: 'Encode and decode GIF images and animations with the Rust gif crate' },
  { name: 'png', summary: 'Encode and decode PNG with the Rust png crate' },
  { name: 'oxipng', summary: 'Optimise PNG files with Oxipng, without losing quality' },
  {
    name: 'heic',
    summary: 'Decode HEIC images, such as iPhone photos, with libheif (LGPL)',
    license: [apache, lgpl],
  },
  {
    name: 'jxr',
    summary: 'Decode JPEG XR images, such as Windows HDR screenshots, with jxrlib',
    license: [apache, bsd],
  },
  { name: 'qoi', summary: 'Encode and decode QOI, the Quite OK Image format' },
  { name: 'resize', summary: 'Scale images up or down with Lanczos, hqx or Magic Kernel' },
].map(({ name, summary, license = apache }) => ({
  id: `@jsquash/${name}`,
  summary,
  license,
  docs: `${repo}/tree/main/packages/${name}`,
  npm: `https://www.npmjs.com/package/@jsquash/${name}`,
}));

// AWS asks for plain text instead of its logo: https://aws.amazon.com/trademark-guidelines/
export const companies = [
  { name: 'Discourse', logo: { file: 'discourse', width: 114, height: 32 } },
  { name: 'Automattic', logo: { file: 'automattic', width: 211, height: 16 } },
  { name: 'Kimi', logo: { file: 'kimi', width: 95, height: 32 } },
  { name: 'Block', logo: { file: 'block', width: 80, height: 24 } },
  { name: 'AWS Samples' },
];

export const users = [
  {
    name: 'Discourse',
    url: 'https://github.com/discourse/discourse',
    summary: 'Optimises images in your browser before upload, using its own',
    link: ['fork of jSquash', 'https://github.com/discourse/jSquash'],
  },
  {
    name: 'Jimp',
    url: 'https://github.com/jimp-dev/jimp',
    summary: 'Offers WebAssembly plugins for AVIF, JPEG, JPEG XL, PNG and WebP',
  },
  {
    name: 'WordPress Studio',
    url: 'https://github.com/Automattic/studio',
    summary: "Reads and writes JPEG, PNG and WebP images in Automattic's local WordPress app",
  },
  {
    name: 'Kimi Code',
    url: 'https://github.com/MoonshotAI/kimi-code',
    summary: "Decodes WebP images for Moonshot AI's coding agent",
  },
  {
    name: 'Decap CMS',
    url: 'https://github.com/decaporg/decap-cms',
    summary: 'Converts images to WebP',
  },
  {
    name: 'Publii',
    url: 'https://github.com/GetPublii/Publii',
    summary: 'Reads and writes AVIF and WebP images for static sites',
  },
  {
    name: 'miniPaint',
    url: 'https://github.com/viliusle/miniPaint',
    summary: 'Saves AVIF images in browsers without an AVIF encoder',
  },
  {
    name: 'Sveltia CMS',
    url: 'https://github.com/sveltia/sveltia-cms',
    summary: 'Converts images to WebP in browsers without a WebP encoder',
  },
  {
    name: 'Buzz',
    url: 'https://github.com/block/buzz-app',
    summary: "Encodes WebP images for messages in Block's team chat app",
  },
  {
    name: 'AgentCore chat sample',
    url: 'https://github.com/aws-samples/sample-multi-agent-orchestration-chat-on-agentcore',
    summary: 'Decodes WebP images in an AWS demo of multi-agent chat',
  },
];

const example = (name) => `${repo}/tree/main/examples/${name}`;

export const runtimes = [
  {
    name: 'Browsers and Web Workers',
    summary: 'Convert images on the page, or use a Web Worker for large ones so the page stays responsive.',
    links: [
      ['CDN', example('with-cdn')],
      ['Web Worker', example('web-workers')],
    ],
  },
  {
    name: 'Bundlers',
    summary: 'The packages are ES modules. Copy the config for your bundler from an example.',
    links: [
      ['Vite', example('with-vite')],
      ['Rollup', example('with-rollup')],
      ['Webpack', example('with-webpack')],
    ],
  },
  {
    name: 'Cloudflare Workers',
    summary: 'Convert images as visitors request them. Wrangler bundles the WebAssembly with your Worker.',
    links: [
      ['ES module', example('cloudflare-worker-esm-format')],
      ['Service worker', example('cloudflare-worker')],
    ],
  },
  {
    name: 'Node.js, Deno and Bun',
    summary: 'Use the same packages on a server. If you only need Node.js, look at Sharp too, which uses native code.',
    links: [
      ['Node.js', example('with-node')],
      ['Deno', example('with-deno')],
    ],
  },
];
