import initWasm, {
  optimise,
  optimise_raw,
} from './codec/pkg/squoosh_oxipng.js';
import wasmModule from './codec/pkg/squoosh_oxipng_bg.wasm';
import { createOptimise } from './optimise.core.js';

const core = createOptimise(async ({ module }) => {
  await initWasm({ module_or_path: module ?? wasmModule });
  return { optimise, optimise_raw };
});

export const init = core.init;
export default core.optimise;
