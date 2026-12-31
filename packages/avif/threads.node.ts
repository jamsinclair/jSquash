// Copied from shared/threads.node.ts. Edit that file, then run `pnpm run sync`.
import { parentPort, type Worker } from 'node:worker_threads';
import type { LoadedCodec, ModuleFactory, ModuleOptions } from './codec.js';

/** Starts a threaded codec once. Later calls share it and its threads. */
export function shareThreads<T>(
  packageName: string,
  createWorker: () => Worker,
  load: () => Promise<LoadedCodec<T>>,
) {
  let pool: { threads: number; loaded: Promise<LoadedCodec<T>> } | undefined;

  // Forget a failed start so the next call can try again
  function forget(error: unknown): never {
    pool = undefined;
    throw error;
  }

  async function start(threads: number): Promise<LoadedCodec<T>> {
    const { factory, module } = await load();
    let codec: Promise<T> | undefined;
    return {
      module,
      factory: (options) =>
        (codec ??= startCodec(factory, createWorker, {
          ...options,
          threads,
        }).catch(forget)),
    };
  }

  return (threads: number): Promise<LoadedCodec<T>> => {
    if (pool && pool.threads !== threads) {
      throw new Error(
        `${packageName} is already using ${pool.threads} threads. You can't change the number once they start.`,
      );
    }
    pool ??= { threads, loaded: start(threads).catch(forget) };
    return pool.loaded;
  };
}

async function startCodec<T>(
  factory: ModuleFactory<T>,
  createWorker: () => Worker,
  options: ModuleOptions,
): Promise<T> {
  const workers: Worker[] = [];
  try {
    return await new Promise<T>((resolve, reject) => {
      factory({
        ...options,
        createWorker() {
          const worker = createWorker();
          workers.push(worker);
          // The codec JS is a browser build, so it sets worker.onmessage
          worker.on('message', (data) =>
            (worker as unknown as BrowserWorker).onmessage({ data }),
          );
          // The first message means the thread is ready. Idle threads
          // shouldn't keep the process open.
          worker.once('message', () => worker.unref());
          worker.on('error', reject);
          return worker;
        },
      }).then(resolve, reject);
    });
  } catch (error) {
    await Promise.all(workers.map((worker) => worker.terminate()));
    throw error;
  }
}

interface BrowserWorker {
  onmessage(event: { data: unknown }): void;
}

/** Runs in each worker. Gives the codec JS the browser globals its threads use. */
export async function runThread(load: () => Promise<unknown>): Promise<void> {
  const scope = globalThis as any;
  scope.self ??= scope;
  scope.WorkerGlobalScope ??= Object;
  scope.name = 'em-pthread';
  scope.postMessage = (data: unknown) => parentPort?.postMessage(data);
  await load();
  // Listen after the codec has set onmessage. Earlier messages wait in the port.
  parentPort?.on('message', (data) => scope.onmessage({ data }));
}
