import factory from './codec/dec/jxl_dec_simd.js';
import { createDecode } from './decode.core.js';
import { readWasm } from './read-wasm.node.js';

const core = createDecode(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/jxl',
        'jxl_dec_simd.wasm',
        () => new URL('./codec/dec/jxl_dec_simd.wasm', import.meta.url),
      ),
}));

export const init = core.init;
export default core.decode;
