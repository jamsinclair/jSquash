import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init as initDecode } from '@jsquash/avif/decode.js';
import encode, { init as initEncode } from '@jsquash/avif/encode.js';

const image = {
  data: new Uint8ClampedArray(4 * 8 * 8).fill(128),
  width: 8,
  height: 8,
  colorSpace: 'srgb' as const,
};

// Serial, and first in this file, so no codec has loaded yet

test.serial(
  'encodes without calling init, loading the file next to the package',
  async (t) => {
    const output = await encode(image, { lossless: true });
    t.true(output instanceof ArrayBuffer);
    t.true(output.byteLength > 0);
  },
);

test.serial(
  'decodes without calling init, loading the file next to the package',
  async (t) => {
    const output = await decode(await getFixturesImage('test.avif'));
    t.is(output?.width, 50);
    t.is(output?.height, 50);
  },
);

test.serial('init() with no options resolves to nothing', async (t) => {
  t.is(await initEncode(), undefined);
  t.is(await initDecode(), undefined);
});

test.serial('encode() started during init() waits for it', async (t) => {
  const module = await importWasmModule(
    'node_modules/@jsquash/avif/codec/enc/avif_enc_simd.wasm',
  );
  const pending = initEncode({ module });
  const output = encode(image);
  await pending;
  t.true((await output) instanceof ArrayBuffer);
});

test.serial('decode() started during init() waits for it', async (t) => {
  const module = await importWasmModule(
    'node_modules/@jsquash/avif/codec/dec/avif_dec.wasm',
  );
  const input = await getFixturesImage('test.avif');
  const pending = initDecode({ module });
  const output = decode(input);
  await pending;
  t.is((await output)?.width, 50);
});
