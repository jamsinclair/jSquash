import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init as initDecode } from '@jsquash/jpeg/decode.js';
import encode, { init as initEncode } from '@jsquash/jpeg/encode.js';
import optimise, { init as initOptimise } from '@jsquash/jpeg/optimise.js';

test('can successfully decode image', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test.jpeg'),
    importWasmModule('node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
});

test('should decode pixel data orientation as is by default', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('exif-rotated-270.jpeg'),
    importWasmModule('node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 100);
  t.is(data.height, 30);
  t.is(data.data.length, 4 * 100 * 30);
  // First pixel should be red
  t.is(data.data[0], 254);
  t.is(data.data[1], 0);
  t.is(data.data[2], 0);
});

test('should decode pixel data in respect to orientation when preserveOrientation is true', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('exif-rotated-270.jpeg'),
    importWasmModule('node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage, { preserveOrientation: true });
  t.is(data.width, 30);
  t.is(data.height, 100);
  t.is(data.data.length, 4 * 30 * 100);
  // First pixel should be green
  t.is(data.data[0], 0);
  t.is(data.data[1], 255);
  t.is(data.data[2], 1);
});

test('[regression] should correctly decode pixel data for jpeg with orientation 6 (90° CW)', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('exif-rotated-90.jpeg'),
    importWasmModule('node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage, { preserveOrientation: true });
  t.is(data.width, 30);
  t.is(data.height, 100);
  t.is(data.data.length, 4 * 30 * 100);
  // First pixel should be red
  t.is(data.data[0], 254);
  t.is(data.data[1], 0);
  t.is(data.data[2], 0);
});

test('can successfully encode image', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm',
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

test('[regression] encodes without progressive or optimize_coding', async (t) => {
  const [decodeWasmModule, encodeWasmModule] = await Promise.all([
    importWasmModule('node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm'),
    importWasmModule('node_modules/@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  await initEncode({ module: encodeWasmModule });

  const size = 128;
  const data = new Uint8ClampedArray(4 * size * size).map((_, i) =>
    i % 4 === 3 ? 255 : 128 + 90 * Math.sin(i / 97) + ((i * 31) % 23),
  );
  const image = {
    data,
    width: size,
    height: size,
    colorSpace: 'srgb' as const,
  };

  for (const options of [{ progressive: false }, { baseline: true }]) {
    const decoded = await decode(
      await encode(image, { ...options, optimize_coding: false }),
    );
    // The decoder returns damaged pixels for a corrupt file, without throwing.
    const error =
      data.reduce((sum, v, i) => sum + Math.abs(v - decoded.data[i]), 0) /
      data.length;
    t.assert(error < 10, `mean pixel error was ${error}`);
  }
});

test('optimise losslessly shrinks a baseline JPEG', async (t) => {
  const [testImage, decodeWasmModule, encodeWasmModule, optimiseWasmModule] =
    await Promise.all([
      getFixturesImage('test.jpeg'),
      importWasmModule('node_modules/@jsquash/jpeg/codec/dec/mozjpeg_dec.wasm'),
      importWasmModule('node_modules/@jsquash/jpeg/codec/enc/mozjpeg_enc.wasm'),
      importWasmModule('node_modules/@jsquash/jpeg/codec/opt/mozjpeg_opt.wasm'),
    ]);
  await initDecode({ module: decodeWasmModule });
  await initEncode({ module: encodeWasmModule });
  await initOptimise({ module: optimiseWasmModule });

  // Build a baseline JPEG with fixed Huffman tables, so there is room to gain.
  const pixels = await decode(testImage);
  const source = await encode(pixels, {
    baseline: true,
    progressive: false,
    optimize_coding: false,
  });

  const optimised = await optimise(source);
  t.assert(optimised instanceof ArrayBuffer);
  t.assert(optimised.byteLength < source.byteLength);

  // Lossless: the decoded pixels must be unchanged.
  const before = await decode(source);
  const after = await decode(optimised);
  t.deepEqual(after.data, before.data);
});

test('optimise copies only the requested metadata', async (t) => {
  const [exifImage, optimiseWasmModule] = await Promise.all([
    getFixturesImage('exif-rotated-270.jpeg'),
    importWasmModule('node_modules/@jsquash/jpeg/codec/opt/mozjpeg_opt.wasm'),
  ]);
  await initOptimise({ module: optimiseWasmModule });

  const stripped = await optimise(exifImage, { copyMarkers: 'none' });
  const kept = await optimise(exifImage, { copyMarkers: 'all' });
  t.assert(kept.byteLength > stripped.byteLength);
});

test('optimise keeps the colour profile by default', async (t) => {
  const [testImage, optimiseWasmModule] = await Promise.all([
    getFixturesImage('test.jpeg'),
    importWasmModule('node_modules/@jsquash/jpeg/codec/opt/mozjpeg_opt.wasm'),
  ]);
  await initOptimise({ module: optimiseWasmModule });

  // Add an APP2 marker with a placeholder profile after the start of the file.
  const jpeg = Buffer.from(testImage);
  const profile = Buffer.from('ICC_PROFILE\0\x01\x01placeholder', 'latin1');
  const source = Buffer.concat([
    jpeg.subarray(0, 2),
    Buffer.from([0xff, 0xe2, 0, profile.length + 2]),
    profile,
    jpeg.subarray(2),
  ]);

  const byDefault = Buffer.from(await optimise(source));
  const stripped = Buffer.from(await optimise(source, { copyMarkers: 'none' }));
  t.true(byDefault.includes(profile));
  t.false(stripped.includes(profile));
});

test('throws an error when the image data is too short', async (t) => {
  const image = { width: 50, height: 50, colorSpace: 'srgb' as const };
  await t.throwsAsync(
    encode({ ...image, data: new Uint8ClampedArray(4 * 50 * 50 - 1) }),
    { instanceOf: TypeError, message: /too short/ },
  );
});
