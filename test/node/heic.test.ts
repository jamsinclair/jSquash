import { createHash } from 'node:crypto';
import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init } from '@jsquash/heic/decode.js';

test.before(async () => {
  await init({
    module: await importWasmModule(
      'node_modules/@jsquash/heic/codec/dec/heic_dec.wasm',
    ),
  });
});

test('can successfully decode image', async (t) => {
  const data = await decode(await getFixturesImage('test.heic'));
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
});

// Fails if a libheif update turns off the deblocking and SAO filters again. See
// the codec Makefile. The hash is of the pixels from libheif's own heif-dec.
test('decodes to the same pixels as a native decoder', async (t) => {
  const { data } = await decode(await getFixturesImage('test.heic'));
  t.is(
    createHash('sha256').update(data).digest('hex'),
    '53d3ad5101b115dac6be7a84bb899291c3d2de2f35fa6816ce2b7a51cd072b42',
  );
});

test('applies the rotation in the file', async (t) => {
  const data = await decode(await getFixturesImage('rotated.heic'));
  t.is(data.width, 30);
  t.is(data.height, 100);
});

test('rejects an empty file, garbage bytes and a cut-off file with a decoding error', async (t) => {
  const image = await getFixturesImage('test.heic');
  for (const input of [
    new ArrayBuffer(0),
    new Uint8Array(100).fill(7).buffer,
    image.slice(0, 300),
  ]) {
    await t.throwsAsync(decode(input), { message: 'Decoding error' });
  }
});
