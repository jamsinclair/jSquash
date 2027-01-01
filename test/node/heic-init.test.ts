import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init } from '@jsquash/heic/decode.js';

const decoderPath = 'node_modules/@jsquash/heic/codec/dec/heic_dec.wasm';

// The smallest valid module. It has no exports, so the codec can't start with it.
const EMPTY_MODULE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);

test.serial('init() throws a TypeError for a bare module', async (t) => {
  const module = await importWasmModule(decoderPath);
  const error = await t.throwsAsync(
    () => init(module as Parameters<typeof init>[0]),
    { instanceOf: TypeError },
  );
  t.regex(error?.message ?? '', /init\(\{ module, \.\.\.options \}\)/);
});

test.serial('init({ threads }) throws, as heic has no threads', async (t) => {
  const options = { threads: 4 } as Parameters<typeof init>[0];
  const error = await t.throwsAsync(() => init(options), {
    instanceOf: TypeError,
  });
  t.regex(error?.message ?? '', /threads/);
});

test.serial(
  'a failed load rejects, and the next call can succeed',
  async (t) => {
    const module = await WebAssembly.compile(EMPTY_MODULE);
    await t.throwsAsync(init({ module }));
    const output = await decode(await getFixturesImage('test.heic'));
    t.is(output.width, 50);
    await init({ module: await importWasmModule(decoderPath) });
  },
);
