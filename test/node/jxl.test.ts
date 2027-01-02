import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init as initDecode } from '@jsquash/jxl/decode.js';
import encode, { init as initEncode } from '@jsquash/jxl/encode.js';

test('can successfully decode image', async (t) => {
  const [testImage, decodeWasmModule] = await Promise.all([
    getFixturesImage('test.jxl'),
    importWasmModule('node_modules/@jsquash/jxl/codec/dec/jxl_dec_simd.wasm'),
  ]);
  await initDecode({ module: decodeWasmModule });
  const data = await decode(testImage);
  t.is(data.width, 50);
  t.is(data.height, 50);
  t.is(data.data.length, 4 * 50 * 50);
});

test('can successfully encode image', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/jxl/codec/enc/jxl_enc_simd.wasm',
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

test('can successfully encode and decode lossless image', async (t) => {
  const [encodeWasmModule, decodeWasmModule] = await Promise.all([
    importWasmModule('node_modules/@jsquash/jxl/codec/enc/jxl_enc_simd.wasm'),
    importWasmModule('node_modules/@jsquash/jxl/codec/dec/jxl_dec_simd.wasm'),
  ]);
  await initEncode({ module: encodeWasmModule });
  await initDecode({ module: decodeWasmModule });

  const originalImageData = {
    width: 10,
    height: 10,
    data: new Uint8ClampedArray(4 * 10 * 10),
    colorSpace: 'srgb' as const,
  };
  // Fill with some non-zero data
  for (let i = 0; i < originalImageData.data.length; i++) {
    originalImageData.data[i] = (i * 3 + 7) % 256;
  }

  const encodedData = await encode(originalImageData, { lossless: true });
  t.assert(encodedData instanceof ArrayBuffer);

  const decodedData = await decode(encodedData);
  if (!decodedData) {
    t.fail('Failed to decode image');
    return;
  }

  t.is(decodedData.width, originalImageData.width);
  t.is(decodedData.height, originalImageData.height);
  t.deepEqual(
    decodedData.data,
    originalImageData.data,
    'Decoded data should match original for lossless',
  );
});

test('encodes lossless even with conflicting quality option', async (t) => {
  const [encodeWasmModule, decodeWasmModule] = await Promise.all([
    importWasmModule('node_modules/@jsquash/jxl/codec/enc/jxl_enc_simd.wasm'),
    importWasmModule('node_modules/@jsquash/jxl/codec/dec/jxl_dec_simd.wasm'),
  ]);
  await initEncode({ module: encodeWasmModule });
  await initDecode({ module: decodeWasmModule });

  const originalImageData = {
    width: 8,
    height: 8,
    data: new Uint8ClampedArray(4 * 8 * 8),
    colorSpace: 'srgb' as const,
  };
  for (let i = 0; i < originalImageData.data.length; i++) {
    originalImageData.data[i] = (i * 5) % 256;
  }

  // Encode with lossless true but also a lossy quality setting
  const encodedData = await encode(originalImageData, {
    lossless: true,
    quality: 50,
  });
  t.assert(encodedData instanceof ArrayBuffer);

  const decodedData = await decode(encodedData);
  if (!decodedData) {
    t.fail('Failed to decode image');
    return;
  }

  t.deepEqual(
    decodedData.data,
    originalImageData.data,
    'Decoded data should match original even with conflicting quality',
  );
});

// Draws lines of repeated 8x12 shapes, like the text in a screenshot
function createTextImage(width: number, height: number) {
  const data = new Uint8ClampedArray(4 * width * height).fill(255);
  let seed = 1;
  const random = (max: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % max;
  };
  const shapes = Array.from({ length: 40 }, () =>
    Array.from({ length: 96 }, () => random(2) === 1),
  );
  for (let top = 8; top + 12 < height; top += 20) {
    for (let left = 8; left + 8 < width; left += 10) {
      shapes[random(shapes.length)].forEach((filled, i) => {
        if (!filled) return;
        const x = left + (i % 8);
        const y = top + Math.floor(i / 8);
        data.fill(30, 4 * (y * width + x), 4 * (y * width + x) + 3);
      });
    }
  }
  return { data, width, height, colorSpace: 'srgb' as const };
}

test('keeps images with repeated shapes small', async (t) => {
  const encodeWasmModule = await importWasmModule(
    'node_modules/@jsquash/jxl/codec/enc/jxl_enc_simd.wasm',
  );
  await initEncode({ module: encodeWasmModule });
  const { byteLength } = await encode(createTextImage(1280, 800), {
    lossless: true,
  });
  // About 37 KB, or 82 KB if the encoder streams. See jxl_enc.cpp.
  t.true(byteLength < 50_000, `${byteLength} bytes`);
});

test('throws an error when the image data is too short', async (t) => {
  const image = { width: 50, height: 50, colorSpace: 'srgb' as const };
  await t.throwsAsync(
    encode({ ...image, data: new Uint8ClampedArray(4 * 50 * 50 - 1) }),
    { instanceOf: TypeError, message: /too short/ },
  );
});
