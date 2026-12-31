import test from 'ava';
import { importWasmModule } from './utils.js';

import { initHqx, initMagicKernel, initResize } from '@jsquash/resize';

// Each init takes an options object, so the old single-argument forms must throw
type InitCall = (value?: unknown) => Promise<void>;

const inits = {
  initResize: initResize as InitCall,
  initHqx: initHqx as InitCall,
  initMagicKernel: initMagicKernel as InitCall,
};

const wasmPaths = {
  initResize:
    'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
  initHqx: 'node_modules/@jsquash/resize/lib/hqx/pkg/squooshhqx_bg.wasm',
  initMagicKernel:
    'node_modules/@jsquash/resize/lib/magic-kernel/pkg/jsquash_magic_kernel_bg.wasm',
} as const;

// Serial, and first in this file, so no build has loaded yet

for (const name of Object.keys(inits) as (keyof typeof inits)[]) {
  test.serial(
    `${name}: every old form throws a TypeError that names ${name}({ module })`,
    async (t) => {
      const module = await importWasmModule(wasmPaths[name]);
      const bytes = new Uint8Array(8);
      const forms: unknown[] = [
        module,
        bytes.buffer,
        bytes,
        'squoosh_resize_bg.wasm',
        new URL('file:///squoosh_resize_bg.wasm'),
        null,
      ];
      for (const form of forms) {
        const error = await t.throwsAsync(() => inits[name](form), {
          instanceOf: TypeError,
        });
        t.regex(
          error?.message ?? '',
          new RegExp(`${name}\\(\\{ module \\}\\)`),
        );
      }
    },
  );

  test.serial(
    `${name}: rejects threads, which this codec does not have`,
    async (t) => {
      const error = await t.throwsAsync(() => inits[name]({ threads: 4 }), {
        instanceOf: TypeError,
      });
      t.regex(
        error?.message ?? '',
        new RegExp(`${name}\\(\\) does not accept threads`),
      );
    },
  );

  test(`${name}: a failed load rejects, and the next call can succeed`, async (t) => {
    await t.throwsAsync(inits[name]({ module: new Uint8Array([0, 1, 2, 3]) }));
    await t.notThrowsAsync(
      inits[name]({ module: await importWasmModule(wasmPaths[name]) }),
    );
  });
}
