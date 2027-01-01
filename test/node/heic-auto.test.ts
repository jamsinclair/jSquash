import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init } from '@jsquash/heic/decode.js';

// Serial, and first in this file, so the codec hasn't loaded yet

test.serial(
  'decodes without calling init, loading the file next to the package',
  async (t) => {
    const output = await decode(await getFixturesImage('test.heic'));
    t.is(output.width, 50);
    t.is(output.height, 50);
  },
);

test.serial('init() with no options resolves to nothing', async (t) => {
  t.is(await init(), undefined);
});

test.serial('decode() started during init() waits for it', async (t) => {
  const module = await importWasmModule(
    'node_modules/@jsquash/heic/codec/dec/heic_dec.wasm',
  );
  const input = await getFixturesImage('test.heic');
  const pending = init({ module });
  const output = decode(input);
  await pending;
  t.is((await output).width, 50);
});
