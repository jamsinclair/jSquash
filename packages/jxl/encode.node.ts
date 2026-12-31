import factory from './codec/enc/jxl_enc_simd.js';
import { createEncode } from './encode.core.js';
import { readWasm } from './read-wasm.node.js';

const core = createEncode(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/jxl',
        'jxl_enc_simd.wasm',
        () => new URL('./codec/enc/jxl_enc_simd.wasm', import.meta.url),
      ),
}));

export const init = core.init;
export default core.encode;
