import initWasm, {
  optimise,
  optimise_raw,
} from './codec/pkg/squoosh_oxipng.js';
import { createOptimise } from './optimise.core.js';
import { readWasm } from './read-wasm.node.js';

const core = createOptimise(async (module) => {
  await initWasm({
    module_or_path:
      module ??
      (await readWasm(
        '@jsquash/oxipng',
        'squoosh_oxipng_bg.wasm',
        () => new URL('./codec/pkg/squoosh_oxipng_bg.wasm', import.meta.url),
      )),
  });
  return { optimise, optimise_raw };
});

export const init = core.init;
export default core.optimise;
