import factory from './codec/opt/mozjpeg_opt.js';
import { createOptimise } from './optimise.core.js';
import { readWasm } from './read-wasm.node.js';

const core = createOptimise(async ({ module }) => ({
  factory,
  module: module
    ? undefined
    : await readWasm(
        '@jsquash/jpeg',
        'mozjpeg_opt.wasm',
        () => new URL('./codec/opt/mozjpeg_opt.wasm', import.meta.url),
      ),
}));

export const init = core.init;
export default core.optimise;
