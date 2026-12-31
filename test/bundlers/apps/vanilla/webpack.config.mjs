import { fileURLToPath } from 'node:url';

// Default webpack 5 settings. Only the entry and output are set.
export default {
  mode: 'production',
  devtool: false,
  context: fileURLToPath(new URL('.', import.meta.url)),
  entry: './main.js',
  target: 'web',
  output: {
    path: fileURLToPath(new URL('../../.tmp/webpack/', import.meta.url)),
    clean: true,
  },
};
