import factory from './codec/enc/mozjpeg_enc.js';
import { createEncode } from './encode.core.js';
import { readWasm } from './read-wasm.node.js';

const core = createEncode(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/jpeg',
        'mozjpeg_enc.wasm',
        () => new URL('./codec/enc/mozjpeg_enc.wasm', import.meta.url),
      ),
}));

export const init = core.init;
export default core.encode;
