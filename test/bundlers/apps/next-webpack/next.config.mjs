import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));

// Threads need cross-origin isolation
const isolation = [
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Embedder-Policy', value: 'require-corp' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: path.resolve(here, '../../../..'),
  // Keep the codecs out of the server bundle so Node.js loads them directly
  serverExternalPackages: [
    '@jsquash/avif',
    '@jsquash/jxl',
    '@jsquash/oxipng',
  ],
  async headers() {
    return [{ source: '/:path*', headers: isolation }];
  },
};

export default nextConfig;
