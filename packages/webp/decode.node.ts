import factory from './codec/dec/webp_dec.js';
import { createDecode } from './decode.core.js';
import { readWasm } from './read-wasm.node.js';

const core = createDecode(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/webp',
        'webp_dec.wasm',
        () => new URL('./codec/dec/webp_dec.wasm', import.meta.url),
      ),
}));

export const init = core.init;
export default core.decode;
