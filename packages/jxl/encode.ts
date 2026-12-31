import type { JXLModule } from './codec/enc/jxl_enc.js';
import type { ModuleFactory, ModuleOptions } from './codec.js';
import { createEncode } from './encode.core.js';
import { simd, threads } from './features.js';

const isNode = () =>
  typeof process !== 'undefined' && process.release?.name === 'node';
const isCloudflareWorker = () =>
  (globalThis.caches as any)?.default !== undefined;
// Safari 27 can crash the page when it runs the threaded build. Chromium browsers
// also say AppleWebKit, but always with version 537.36.
const isSafari = () => /AppleWebKit\/(?!537\.36)/.test(navigator.userAgent);

// Keep the URL inside new Worker(). Bundlers look for that pattern.
const createWorker = () =>
  new Worker(new URL('./codec/enc/jxl_enc_mt_simd.js', import.meta.url), {
    type: 'module',
    name: 'em-pthread',
  });

// The codec JS waits forever for a worker that can't start, so reject instead
async function startThreaded(
  factory: ModuleFactory<JXLModule>,
  options?: ModuleOptions,
): Promise<JXLModule> {
  const workers: Worker[] = [];
  try {
    return await new Promise<JXLModule>((resolve, reject) => {
      factory({
        ...options,
        threads: navigator.hardwareConcurrency,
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
    throw error;
  }
}

const loadSingle = async () =>
  (await import('./codec/enc/jxl_enc_simd.js')).default;

const core = createEncode(async ({ module }) => {
  // A module passed to init is always the single-threaded SIMD build
  if (module) return { factory: await loadSingle() };
  if (!simd()) {
    return { factory: (await import('./codec/enc/jxl_enc.js')).default };
  }
  if (!isNode() && !isCloudflareWorker() && !isSafari() && threads()) {
    const { default: factory } = await import('./codec/enc/jxl_enc_mt_simd.js');
    return {
      factory: (options) =>
        startThreaded(factory, options).catch(async () =>
          (await loadSingle())(options),
        ),
    };
  }
  return { factory: await loadSingle() };
});

export const init = core.init;
export default core.encode;
