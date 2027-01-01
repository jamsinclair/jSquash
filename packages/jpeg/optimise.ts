import factory from './codec/opt/mozjpeg_opt.js';
import { createOptimise } from './optimise.core.js';

const core = createOptimise(async () => ({ factory }));

export const init = core.init;
export default core.optimise;
