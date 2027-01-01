import { fileURLToPath } from 'node:url';
import nodeResolve from '@rollup/plugin-node-resolve';
import { importMetaAssets } from '@web/rollup-plugin-import-meta-assets';

const here = fileURLToPath(new URL('.', import.meta.url));

export default {
  input: [`${here}main.js`, `${here}worker.js`],
  output: {
    dir: fileURLToPath(new URL('../../.tmp/rollup/', import.meta.url)),
    format: 'es',
    entryFileNames: '[name].js',
    chunkFileNames: 'chunks/[name]-[hash].js',
  },
  plugins: [
    nodeResolve({ browser: true }),
    // worker.js is an entry above. The plugin would copy it without bundling it.
    importMetaAssets({ exclude: `${here}main.js` }),
  ],
};
