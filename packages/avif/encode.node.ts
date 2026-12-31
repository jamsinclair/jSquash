import factory from './codec/enc/avif_enc_simd.js';
import { createEncode } from './encode.core.js';
import { readWasm } from './read-wasm.node.js';

const core = createEncode(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/avif',
        'avif_enc_simd.wasm',
        () => new URL('./codec/enc/avif_enc_simd.wasm', import.meta.url),
      ),
}));

export const init = core.init;
export default core.encode;
