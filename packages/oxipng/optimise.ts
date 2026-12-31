/**
 * Copyright 2020 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

/**
 * Notice: I (Jamie Sinclair) have modified the code
 * - Use mutli-threading only in a Worker context
 * - Use multi-threading only if the browser has hardware concurrency > 1
 * - Load the single-threaded build when the caller passes a module
 */
import type { InitInput } from './codec/pkg/squoosh_oxipng.js';
import { createOptimise, Codec } from './optimise.core.js';
import { threads } from './features.js';
import { setCreateWorker } from './threads.js';

async function loadSingle(module: InitInput | undefined): Promise<Codec> {
  const {
    default: init,
    optimise,
    optimise_raw,
  } = await import('./codec/pkg/squoosh_oxipng.js');
  await init({ module_or_path: module });
  return { optimise, optimise_raw };
}

// Keep the URL inside new Worker(). Bundlers look for that pattern.
setCreateWorker(
  () =>
    new Worker(new URL('./thread-worker.js', import.meta.url), {
      type: 'module',
    }),
);

let threaded: Promise<Codec> | undefined;

// Shared so that a second init() reuses the thread pool instead of starting another
function loadThreaded(): Promise<Codec> {
  if (!threaded) {
    threaded = (async () => {
      const {
        default: init,
        initThreadPool,
        optimise,
        optimise_raw,
      } = await import('./codec/pkg-parallel/squoosh_oxipng.js');
      await init();
      await initThreadPool(globalThis.navigator.hardwareConcurrency);
      return { optimise, optimise_raw };
    })();
    threaded.catch(() => {
      threaded = undefined;
    });
  }
  return threaded;
}

const core = createOptimise(({ module }) => {
  const hasHardwareConcurrency = globalThis.navigator?.hardwareConcurrency > 1;
  const isWorker =
    typeof self !== 'undefined' &&
    typeof WorkerGlobalScope !== 'undefined' &&
    self instanceof WorkerGlobalScope;
  // Safari before 16.4 can't start a worker from inside a worker
  const canStartWorkers = typeof Worker !== 'undefined';

  // We only use multi-threading if the browser has threads and we're in a Worker context
  // This is a caveat of threading library we use (wasm-bindgen-rayon)
  // A custom module always gets the single-threaded build
  if (
    module === undefined &&
    isWorker &&
    canStartWorkers &&
    hasHardwareConcurrency &&
    threads()
  ) {
    // Some bundlers copy the worker file without the file it imports
    return loadThreaded().catch(() => loadSingle(module));
  }
  return loadSingle(module);
});

export const init = core.init;
export default core.optimise;
