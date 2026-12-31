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
 * Notice: I (Jamie Sinclair) have copied this code from the original and modified
 * to align with the jSquash project structure.
 */
import type { QOIModule } from './codec/enc/qoi_enc.js';

import qoi_enc from './codec/enc/qoi_enc.js';
import { initEmscriptenModule } from './utils.js';
import type { EmscriptenWasm } from './emscripten-types.js';

let emscriptenModule: Promise<QOIModule>;

export async function init(
  moduleOptionOverrides?: Partial<EmscriptenWasm.ModuleOpts>,
): Promise<void>;
export async function init(
  module: WebAssembly.Module | null | undefined,
  moduleOptionOverrides: Partial<EmscriptenWasm.ModuleOpts> | undefined,
): Promise<void>;
export async function init(
  module?: WebAssembly.Module | null,
  moduleOptionOverrides?: Partial<EmscriptenWasm.ModuleOpts>,
): Promise<void> {
  let actualModule: WebAssembly.Module | null | undefined = module;
  let actualOptions: Partial<EmscriptenWasm.ModuleOpts> | undefined =
    moduleOptionOverrides;

  // If only one argument is provided and it's not a WebAssembly.Module
  if (arguments.length === 1 && !(module instanceof WebAssembly.Module)) {
    actualModule = undefined;
    actualOptions = module as unknown as Partial<EmscriptenWasm.ModuleOpts>;
  }

  emscriptenModule = initEmscriptenModule(qoi_enc, actualModule, actualOptions);
}

export default async function encode(data: ImageData): Promise<ArrayBuffer> {
  if (!emscriptenModule) await init();

  const module = await emscriptenModule;
  const resultView = module.encode(data.data, data.width, data.height);
  // wasm can't run on SharedArrayBuffers, so we hard-cast to ArrayBuffer.
  return resultView.buffer as ArrayBuffer;
}
