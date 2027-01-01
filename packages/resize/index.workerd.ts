import initResizeWasm, {
  resize as wasmResize,
} from './lib/resize/pkg/squoosh_resize.js';
import initHqxWasm, { resize as wasmHqx } from './lib/hqx/pkg/squooshhqx.js';
import initMagicKernelWasm, {
  resize as wasmMagicKernel,
} from './lib/magic-kernel/pkg/jsquash_magic_kernel.js';
import resizeModule from './lib/resize/pkg/squoosh_resize_bg.wasm';
import hqxModule from './lib/hqx/pkg/squooshhqx_bg.wasm';
import magicKernelModule from './lib/magic-kernel/pkg/jsquash_magic_kernel_bg.wasm';
import { createResize } from './resize.core.js';

export type { InitOptions } from './resize.core.js';

const core = createResize({
  async resize({ module }) {
    await initResizeWasm({ module_or_path: module ?? resizeModule });
    return wasmResize;
  },
  async hqx({ module }) {
    await initHqxWasm({ module_or_path: module ?? hqxModule });
    return wasmHqx;
  },
  async magicKernel({ module }) {
    await initMagicKernelWasm({ module_or_path: module ?? magicKernelModule });
    return wasmMagicKernel;
  },
});

export const { initResize, initHqx, initMagicKernel } = core;
export default core.resize;
