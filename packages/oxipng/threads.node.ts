import { once } from 'node:events';
import { Worker } from 'node:worker_threads';
import type { wbg_rayon_PoolBuilder } from './codec/pkg-parallel/squoosh_oxipng.js';

/** Replaces the function wasm-bindgen-rayon uses to start Web Workers. */
export async function startWorkers(
  module: WebAssembly.Module,
  memory: WebAssembly.Memory,
  builder: wbg_rayon_PoolBuilder,
): Promise<void> {
  const workerData = { module, memory, receiver: builder.receiver() };
  const workers = Array.from(
    { length: builder.numThreads() },
    () =>
      new Worker(new URL('./thread-worker.node.js', import.meta.url), {
        workerData,
        // Flags such as --input-type stop a worker from loading its file
        execArgv: [],
      }),
  );
  try {
    // Rejects if the worker emits an error first
    await Promise.all(workers.map((worker) => once(worker, 'message')));
  } catch (error) {
    await Promise.all(workers.map((worker) => worker.terminate()));
    throw error;
  }
  builder.build();
  // Idle threads shouldn't keep the process running
  for (const worker of workers) worker.unref();
}
