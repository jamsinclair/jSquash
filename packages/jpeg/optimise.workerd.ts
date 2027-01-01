import factory from './codec/opt/mozjpeg_opt.js';
import module from './codec/opt/mozjpeg_opt.wasm';
import { createOptimise } from './optimise.core.js';

const core = createOptimise(async () => ({ factory, module }));

export const init = core.init;
export default core.optimise;
