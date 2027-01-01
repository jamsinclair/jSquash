import { defineConfig } from 'astro/config';

// Turns on threads for avif, jxl and oxipng in `astro dev`. netlify.toml does this for the live site.
// Astro's `server.headers` skips 304 responses, which makes Safari block the workers
const crossOriginIsolation = {
  name: 'cross-origin-isolation',
  configureServer({ middlewares }) {
    middlewares.use((_request, response, next) => {
      response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
      next();
    });
  },
};

export default defineConfig({
  site: 'https://getjsquash.netlify.app',
  compressHTML: true, // The default drops the space between a line of text and a link
  build: { inlineStylesheets: 'always' },
  vite: {
    plugins: [crossOriginIsolation],
    worker: { format: 'es' },
    optimizeDeps: {
      exclude: [
        '@jsquash/avif',
        '@jsquash/gif',
        '@jsquash/jpeg',
        '@jsquash/jxl',
        '@jsquash/oxipng',
        '@jsquash/png',
        '@jsquash/resize',
        '@jsquash/webp',
      ],
    },
  },
});
