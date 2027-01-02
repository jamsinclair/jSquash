import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import { init as initDecode, decode } from '@jsquash/png/decode.js';
import encode, { init as initEncode } from '@jsquash/png/encode.js';

test('can successfully decode image', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage, { bitDepth: 8 });
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.assert(data.data instanceof Uint8ClampedArray);
});

test('can successfully decode png with invalid ICC profile checksum', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('bad-icc-profile.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 16);
  t.is(data.height, 16);
  t.is(data.data.length, 4 * 16 * 16);
  t.assert(data.data instanceof Uint8ClampedArray);
});

test('can successfully decode png with no alpha', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test-rgb.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.assert(data.data instanceof Uint8ClampedArray);
});

test('can successfully decode grayscale png with no alpha', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test-grayscale.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.assert(data.data instanceof Uint8ClampedArray);
});

test('can successfully decode grayscale png with alpha', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test-grayscale-alpha.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.assert(data.data instanceof Uint8ClampedArray);
});

test('can successfully encode image', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm',
  );
  await initEncode({ module: encodeWasmModule });
  const data = await encode({
    data: new Uint8ClampedArray(4 * 50 * 50),
    height: 50,
    width: 50,
    colorSpace: 'srgb',
  });
  t.assert(data instanceof ArrayBuffer);
});

test('can successfully decode 16bit image to RGB8', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test-16bit.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.is(data.data.byteLength, 4 * 50 * 50);
  t.assert(data.data instanceof Uint8ClampedArray);
});

test('can successfully decode 8bit image to RGB16', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage, { bitDepth: 16 });
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.is(data.data.byteLength, 8 * 50 * 50);
  t.assert(data.data instanceof Uint16Array);
});

test('can successfully decode 16bit image to RGB16', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test-16bit.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage, { bitDepth: 16 });
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.is(data.data.byteLength, 8 * 50 * 50);
  t.assert(data.data instanceof Uint16Array);
});

test('can successfully decode 16bit rgb image to RGB16', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test-rgb-16bit.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage, { bitDepth: 16 });
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.is(data.data.byteLength, 8 * 50 * 50);
  t.assert(data.data instanceof Uint16Array);
});

test('can successfully decode 16bit grayscale image to RGB16', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test-grayscale-16bit.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage, { bitDepth: 16 });
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.is(data.data.byteLength, 8 * 50 * 50);
  t.assert(data.data instanceof Uint16Array);
});

test('can successfully decode 16bit grayscale alpha image to RGB16', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test-grayscale-alpha-16bit.png'),
    importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage, { bitDepth: 16 });
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
  t.is(data.data.byteLength, 8 * 50 * 50);
  t.assert(data.data instanceof Uint16Array);
});

test('can successfully encode 16bit image', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm',
  );
  await initEncode({ module: encodeWasmModule });
  const data = await encode(
    {
      data: new Uint16Array(4 * 50 * 50),
      height: 50,
      width: 50,
    },
    { bitDepth: 16 },
  );
  t.assert(data instanceof ArrayBuffer);
});

test('preserves 16-bit channel values when encoding', async (t) => {
  const wasmModule = await importWasmModule(
    'node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm',
  );
  await Promise.all([
    initEncode({ module: wasmModule }),
    initDecode({ module: wasmModule }),
  ]);

  const pixels = new Uint16Array([0x1234, 0x5678, 0x9abc, 0xdef0]);
  const encoded = await encode(
    { data: pixels, width: 1, height: 1 },
    { bitDepth: 16 },
  );

  t.deepEqual((await decode(encoded, { bitDepth: 16 })).data, pixels);
});

test('encodes 8-bit data from a view into a larger buffer', async (t) => {
  const wasmModule = await importWasmModule(
    'node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm',
  );
  await Promise.all([
    initEncode({ module: wasmModule }),
    initDecode({ module: wasmModule }),
  ]);

  const pixels = new Uint8ClampedArray([10, 20, 30, 255, 40, 50, 60, 255]);
  const larger = new Uint8ClampedArray(pixels.length + 8).fill(99);
  larger.set(pixels, 4);
  const encoded = await encode({
    data: larger.subarray(4, 4 + pixels.length),
    width: 2,
    height: 1,
    colorSpace: 'srgb',
  });

  t.deepEqual((await decode(encoded)).data, pixels);
});

test('throws error if bitDepth is not 8 or 16', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm',
  );
  await initEncode({ module: encodeWasmModule });
  const error = await t.throwsAsync(() =>
    // @ts-expect-error - we're testing invalid bit depths
    encode(
      {
        data: new Uint8ClampedArray(4 * 50 * 50),
        height: 50,
        width: 50,
        colorSpace: 'srgb',
      },
      { bitDepth: 32 },
    ),
  );
  if (!error) {
    t.fail('Expected error to be thrown');
    return;
  }
  t.is(error.message, 'Invalid bit depth. Must be either 8 or 16.');
});

test('throws error if array is Uint16Array and bitDepth is 8', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm',
  );
  await initEncode({ module: encodeWasmModule });
  const error = await t.throwsAsync(() =>
    // @ts-expect-error - we're testing incorrect data type
    encode(
      {
        data: new Uint16Array(4 * 50 * 50),
        height: 50,
        width: 50,
      },
      { bitDepth: 8 },
    ),
  );
  if (!error) {
    t.fail('Expected error to be thrown');
    return;
  }
  t.is(
    error.message,
    'Invalid bit depth, must be 16 for Uint16Array or manually convert to RGB8 values with Uint8Array.',
  );
});

test('throws error if array is Uint8Array and bitDepth is 16', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm',
  );
  await initEncode({ module: encodeWasmModule });
  const error = await t.throwsAsync(() =>
    // @ts-expect-error - we're testing incorrect data type
    encode(
      {
        data: new Uint8ClampedArray(4 * 50 * 50),
        height: 50,
        width: 50,
      },
      { bitDepth: 16 },
    ),
  );
  if (!error) {
    t.fail('Expected error to be thrown');
    return;
  }
  t.is(
    error.message,
    'Invalid bit depth, must be 8 for Uint8Array or manually convert to RGB16 values with Uint16Array.',
  );
});

test('throws an error when the image data is too short', async (t) => {
  const image = { width: 50, height: 50, colorSpace: 'srgb' as const };
  await t.throwsAsync(
    encode({ ...image, data: new Uint8ClampedArray(4 * 50 * 50 - 1) }),
    { instanceOf: TypeError, message: /too short/ },
  );
  await t.throwsAsync(
    encode(
      { ...image, data: new Uint16Array(4 * 50 * 50 - 1) },
      { bitDepth: 16 },
    ),
    { instanceOf: TypeError, message: /too short/ },
  );
});
