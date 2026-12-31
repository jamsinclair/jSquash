import type { wbg_rayon_PoolBuilder } from './codec/pkg-parallel/squoosh_oxipng.js';

let createWorker: () => Worker;

/**
 * optimise.ts creates the workers, so that this file never points at one.
 * A worker imports this file too, and Turbopack hangs on that loop.
 */
export function setCreateWorker(create: () => Worker): void {
  createWorker = create;
}

// Firefox can stop workers that nothing refers to
// https://bugzilla.mozilla.org/show_bug.cgi?id=1702191
let running: Worker[] = [];

/** Replaces the function wasm-bindgen-rayon uses to start Web Workers. */
export async function startWorkers(
  module: WebAssembly.Module,
  memory: WebAssembly.Memory,
  builder: wbg_rayon_PoolBuilder,
): Promise<void> {
  const receiver = builder.receiver();
  const workers = Array.from({ length: builder.numThreads() }, () =>
    createWorker(),
  );
  try {
    await Promise.all(
      workers.map(
        (worker) =>
          new Promise((resolve, reject) => {
            worker.addEventListener('message', resolve, { once: true });
            worker.addEventListener('error', reject, { once: true });
            worker.postMessage({ module, memory, receiver });
          }),
      ),
    );
  } catch (error) {
    workers.forEach((worker) => worker.terminate());
    throw error;
  }
  running = workers;
  builder.build();
}
