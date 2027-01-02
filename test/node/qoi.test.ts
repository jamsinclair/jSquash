import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init as initDecode } from '@jsquash/qoi/decode.js';
import encode, { init as initEncode } from '@jsquash/qoi/encode.js';

test('can successfully decode image', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test.qoi'),
    importWasmModule('node_modules/@jsquash/qoi/codec/dec/qoi_dec.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
});

test('can successfully encode image', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/qoi/codec/enc/qoi_enc.wasm',
  );
  await initEncode({ module: encodeWasmModule });
  const data = await encode({
    data: new Uint8ClampedArray(4 * 50 * 50),
    height: 50,
    width: 50,
    colorSpace: 'srgb' as const,
  });
  t.assert(data instanceof ArrayBuffer);
});

test('rejects an empty file and garbage bytes with a decoding error', async (t) => {
  await t.throwsAsync(decode(new ArrayBuffer(0)), {
    message: 'Decoding error',
  });
  await t.throwsAsync(decode(new Uint8Array(100).fill(7).buffer), {
    message: 'Decoding error',
  });
});

test('throws an error when the image data is too short', async (t) => {
  const image = { width: 50, height: 50, colorSpace: 'srgb' as const };
  await t.throwsAsync(
    encode({ ...image, data: new Uint8ClampedArray(4 * 50 * 50 - 1) }),
    { instanceOf: TypeError, message: /too short/ },
  );
});
