import factory from './codec/dec/heic_dec.js';
import { createDecode } from './decode.core.js';
import { readWasm } from './read-wasm.node.js';

const core = createDecode(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/heic',
        'heic_dec.wasm',
        () => new URL('./codec/dec/heic_dec.wasm', import.meta.url),
      ),
}));

export const init = core.init;
export default core.decode;
