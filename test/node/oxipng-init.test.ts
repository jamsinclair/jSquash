import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import optimise, { init } from '@jsquash/oxipng/optimise.js';

const wasmPath =
  'node_modules/@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm';

// Serial, and first in this file, so no build has loaded yet

test.serial(
  'every old init form throws a TypeError that names init({ module })',
  async (t) => {
    const module = await importWasmModule(wasmPath);
    const bytes = new Uint8Array(8);
    const forms: unknown[] = [
      module,
      bytes.buffer,
      bytes,
      'squoosh_oxipng_bg.wasm',
      new URL('file:///squoosh_oxipng_bg.wasm'),
      null,
    ];
    for (const form of forms) {
      const error = await t.throwsAsync(
        () => init(form as Parameters<typeof init>[0]),
        { instanceOf: TypeError },
      );
      t.regex(error?.message ?? '', /init\(\{ module \}\)/);
    }
  },
);

test.serial(
  'a failed load rejects, and the next call can succeed',
  async (t) => {
    await t.throwsAsync(init({ module: new Uint8Array([0, 1, 2, 3]) }));
    await init({ module: await importWasmModule(wasmPath) });
    const output = await optimise(await getFixturesImage('test.png'));
    t.true(output instanceof ArrayBuffer);
  },
);
