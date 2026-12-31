import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://jsquash.netlify.app',
  compressHTML: true, // The default drops the space between a line of text and a link
  build: { inlineStylesheets: 'always' },
  vite: {
    worker: { format: 'es' },
    optimizeDeps: {
      exclude: [
        '@jsquash/avif',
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
