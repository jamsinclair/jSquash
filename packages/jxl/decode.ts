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
 * Notice: I (Jamie Sinclair) have copied this code from the @jsquash/webp decode module
 * and modified it to decode JPEG XL images.
 */

import type { JXLModule } from './codec/dec/jxl_dec.js';
import { simd } from 'wasm-feature-detect';
import { initEmscriptenModule } from './utils.js';
import type { EmscriptenWasm } from './emscripten-types.js';

let emscriptenModule: Promise<JXLModule>;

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
): Promise<JXLModule> {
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

async function loadFactory(hasModule: boolean) {
  // A module passed to init is always the SIMD build
  if (hasModule || (await simd())) {
    return (await import('./codec/dec/jxl_dec_simd.js')).default;
  }
  return (await import('./codec/dec/jxl_dec.js')).default;
}

export default async function decode(buffer: ArrayBuffer): Promise<ImageData> {
  if (!emscriptenModule) emscriptenModule = init();

  const module = await emscriptenModule;
  const result = module.decode(buffer);
  if (!result) throw new Error('Decoding error');
  return result;
}
