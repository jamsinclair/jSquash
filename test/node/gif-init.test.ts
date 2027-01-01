import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init as initDecode } from '@jsquash/gif/decode.js';
import encode, { init as initEncode } from '@jsquash/gif/encode.js';

const wasmPath = 'node_modules/@jsquash/gif/codec/pkg/squoosh_gif_bg.wasm';

// Serial, and first in this file, so no codec has loaded yet

test.serial(
  'every old init form throws a TypeError that names init({ module })',
  async (t) => {
    const bytes = new Uint8Array(8);
    const forms: unknown[] = [
      await importWasmModule(wasmPath),
      bytes.buffer,
      bytes,
      'squoosh_gif_bg.wasm',
      new URL('file:///squoosh_gif_bg.wasm'),
      null,
    ];
    for (const init of [initEncode, initDecode]) {
      for (const form of forms) {
        const error = await t.throwsAsync(
          () => init(form as Parameters<typeof init>[0]),
          { instanceOf: TypeError },
        );
        t.regex(error?.message ?? '', /init\(\{ module \}\)/);
      }
    }
  },
);

test.serial('init({ threads }) throws, as gif has no threads', async (t) => {
  for (const init of [initEncode, initDecode]) {
    const options = { threads: 4 } as Parameters<typeof init>[0];
    const error = await t.throwsAsync(() => init(options), {
      instanceOf: TypeError,
    });
    t.regex(error?.message ?? '', /threads/);
  }
});

test.serial(
  'a failed load rejects, and the next call can succeed',
  async (t) => {
    const module = new Uint8Array([0, 1, 2, 3]);
    await t.throwsAsync(initEncode({ module }));
    await t.throwsAsync(initDecode({ module }));
    await initEncode({ module: await importWasmModule(wasmPath) });
    const output = await encode({
      data: new Uint8ClampedArray(4 * 8 * 8),
      width: 8,
      height: 8,
      colorSpace: 'srgb',
    });
    t.true(output instanceof ArrayBuffer);
    const image = await decode(await getFixturesImage('test.gif'));
    t.is(image.width, 50);
  },
);
