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
 * Notice: I (Jamie Sinclair) have modified this file.
 * Updated to support a partial subset of JPEG XL encoding options to be provided.
 * The options are defaulted to defaults from the meta.ts file.
 */
import type { EncodeOptions } from './meta.js';
import type { JXLModule } from './codec/enc/jxl_enc.js';

import { defaultOptions } from './meta.js';
import { simd, threads } from 'wasm-feature-detect';
import { initEmscriptenModule } from './utils.js';
import type { EmscriptenWasm } from './emscripten-types.js';

type Factory = EmscriptenWasm.ModuleFactory<JXLModule>;

let emscriptenModule: Promise<JXLModule>;

const isRunningInNode = () =>
  typeof process !== 'undefined' &&
  process.release &&
  process.release.name === 'node';
const isRunningInCloudflareWorker = () =>
  (globalThis.caches as any)?.default !== undefined;

export async function init(
  moduleOptionOverrides?: Partial<EmscriptenWasm.ModuleOpts>,
): Promise<JXLModule>;
export async function init(
  module: WebAssembly.Module | null | undefined,
  moduleOptionOverrides: Partial<EmscriptenWasm.ModuleOpts> | undefined,
): Promise<JXLModule>;
export async function init(
  module?: WebAssembly.Module | null,
  moduleOptionOverrides?: Partial<EmscriptenWasm.ModuleOpts>,
) {
  let actualModule: WebAssembly.Module | null | undefined = module;
  let actualOptions: Partial<EmscriptenWasm.ModuleOpts> | undefined =
    moduleOptionOverrides;

  // If only one argument is provided and it's not a WebAssembly.Module
  if (arguments.length === 1 && !(module instanceof WebAssembly.Module)) {
    actualModule = undefined;
    actualOptions = module as unknown as Partial<EmscriptenWasm.ModuleOpts>;
  }

  emscriptenModule = loadFactory(!!actualModule).then((factory) =>
    initEmscriptenModule(factory, actualModule, actualOptions),
  );
  return emscriptenModule;
}

async function loadFactory(hasModule: boolean): Promise<Factory> {
  // A module passed to init is always the single-threaded SIMD build
  if (hasModule) return loadSingle();
  if (!(await simd())) return (await import('./codec/enc/jxl_enc.js')).default;
  if (
    !isRunningInNode() &&
    !isRunningInCloudflareWorker() &&
    (await threads())
  ) {
    const { default: factory } = await import('./codec/enc/jxl_enc_mt_simd.js');
    return (options) =>
      startThreaded(factory, options).catch(async () =>
        (await loadSingle())(options),
      );
  }
  return loadSingle();
}

const loadSingle = async () =>
  (await import('./codec/enc/jxl_enc_simd.js')).default;

// Keep the URL inside new Worker(). Bundlers look for that pattern.
const createWorker = () =>
  new Worker(new URL('./codec/enc/jxl_enc_mt_simd.js', import.meta.url), {
    type: 'module',
    name: 'em-pthread',
  });

// The codec JS waits forever for a worker that can't start, so reject instead
async function startThreaded(
  factory: Factory,
  options?: EmscriptenWasm.ModuleOpts,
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

export default async function encode(
  data: ImageData,
  options: Partial<EncodeOptions> = {},
): Promise<ArrayBuffer> {
  if (!emscriptenModule) emscriptenModule = init();

  const module = await emscriptenModule;
  const _options = { ...defaultOptions, ...options };

  if (_options.lossless) {
    if (options.quality !== undefined && options.quality !== 100) {
      console.warn(
        'JXL lossless: Quality setting is ignored when lossless is enabled (quality must be 100).',
      );
    }

    if (options.lossyModular) {
      console.warn(
        'JXL lossless: LossyModular setting is ignored when lossless is enabled (lossyModular must be false).',
      );
    }

    if (options.lossyPalette) {
      console.warn(
        'JXL lossless: LossyPalette setting is ignored when lossless is enabled (lossyPalette must be false).',
      );
    }

    _options.quality = 100;
    _options.lossyModular = false;
    _options.lossyPalette = false;
  }

  const resultView = module.encode(
    data.data,
    data.width,
    data.height,
    _options,
  );
  if (!resultView) {
    throw new Error('Encoding error.');
  }

  return resultView.buffer as ArrayBuffer;
}
