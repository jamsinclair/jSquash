import type { InitInput } from './codec/pkg/squoosh_oxipng.js';
import initWasm, {
  optimise,
  optimise_raw,
} from './codec/pkg/squoosh_oxipng.js';
import { createOptimise, Codec } from './optimise.core.js';
import { readWasm } from './read-wasm.node.js';

async function loadSingle(module: InitInput | undefined): Promise<Codec> {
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
}

let pool: { threads: number; codec: Promise<Codec> } | undefined;

// The Wasm can only start one thread pool, so later calls share the first
function loadThreaded(threads: number): Promise<Codec> {
  if (pool && pool.threads !== threads) {
    throw new Error(
      `@jsquash/oxipng is already using ${pool.threads} threads. You can't change the number once they start.`,
    );
  }
  if (!pool) {
    const codec = startThreads(threads);
    pool = { threads, codec };
    codec.catch(() => {
      pool = undefined;
    });
  }
  return pool.codec;
}

async function startThreads(threads: number): Promise<Codec> {
  const {
    default: init,
    initThreadPool,
    optimise,
    optimise_raw,
  } = await import('./codec/pkg-parallel/squoosh_oxipng.node.js');
  await init({
    module_or_path: await readWasm(
      '@jsquash/oxipng',
      'squoosh_oxipng_bg.wasm',
      () =>
        new URL('./codec/pkg-parallel/squoosh_oxipng_bg.wasm', import.meta.url),
    ),
  });
  await initThreadPool(threads);
  return { optimise, optimise_raw };
}

const core = createOptimise(({ module, threads = 1 }) =>
  threads > 1 ? loadThreaded(threads) : loadSingle(module),
);

export const init = core.init;
export default core.optimise;
