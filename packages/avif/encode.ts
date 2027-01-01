import type { AVIFModule } from './codec/enc/avif_enc.js';
import type { ModuleFactory, ModuleOptions } from './codec.js';
import { createEncode, MAX_THREADS } from './encode.core.js';
import { simd, threads } from './features.js';

const isNode = () =>
  typeof process !== 'undefined' && process.release?.name === 'node';
const isCloudflareWorker = () =>
  (globalThis.caches as any)?.default !== undefined;

// Keep the URL inside new Worker(). Bundlers look for that pattern.
// The codec JS checks for the name em-pthread. webpack would also use it for the
// output file, and fail if avif and jxl both do, so the comment sets another name.
const createWorker = () =>
  new Worker(
    /* webpackChunkName: "jsquash-avif-worker" */
    new URL('./codec/enc/avif_enc_mt_simd.js', import.meta.url),
    { type: 'module', name: 'em-pthread' },
  );

// Shared so that a second init() reuses the threads instead of starting more
let threaded: Promise<AVIFModule> | undefined;

// The codec JS waits forever for a worker that can't start, so reject instead
async function startThreaded(
  factory: ModuleFactory<AVIFModule>,
  options?: ModuleOptions,
): Promise<AVIFModule> {
  const workers: Worker[] = [];
  try {
    return await new Promise<AVIFModule>((resolve, reject) => {
      factory({
        ...options,
        threads: Math.min(navigator.hardwareConcurrency, MAX_THREADS),
        createWorker() {
          const worker = createWorker();
          workers.push(worker);
          worker.addEventListener('error', reject);
          return worker;
        },
      }).then(resolve, reject);
    });
  } catch (error) {
    workers.forEach((worker) => worker.terminate());
    threaded = undefined;
    throw error;
  }
}

const loadSingle = async () =>
  (await import('./codec/enc/avif_enc_simd.js')).default;

const core = createEncode(async ({ module }) => {
  // A module passed to init is always the single-threaded SIMD build
  if (module) return { factory: await loadSingle() };
  if (!simd()) {
    return { factory: (await import('./codec/enc/avif_enc.js')).default };
  }
  if (!isNode() && !isCloudflareWorker() && threads()) {
    const { default: factory } =
      await import('./codec/enc/avif_enc_mt_simd.js');
    return {
      factory: (options) =>
        (threaded ??= startThreaded(factory, options)).catch(async () =>
          (await loadSingle())(options),
        ),
    };
  }
  return { factory: await loadSingle() };
});

export const init = core.init;
export default core.encode;
