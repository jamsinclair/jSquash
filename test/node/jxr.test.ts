import test, { type ExecutionContext } from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init } from '@jsquash/jxr/decode.js';

// The fixtures hold the same 50x30 pattern, made with jxrlib's lossless encoder.
// Red grows to the right, green grows downwards, and blue has a step halfway.
//   test.jxr     8-bit BGRA. The bottom half is half transparent.
//   rotated.jxr  8-bit RGB, with the file saying to rotate it clockwise and then
//                flip it vertically.
//   hdr.jxr      16-bit float RGBA, 4 times brighter. Alpha is 0 everywhere.
const WIDTH = 50;
const HEIGHT = 30;
const pattern = (x: number, y: number) => [
  x / (WIDTH - 1),
  y / (HEIGHT - 1),
  x < WIDTH / 2 ? 0.25 : 0.75,
];
const toLinear = (value: number) =>
  value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;

function checkPixels(
  t: ExecutionContext,
  image: { data: ArrayLike<number>; width: number },
  expected: (x: number, y: number) => number[],
  tolerance: number,
  place = (x: number, y: number) => [x, y],
) {
  let largest = 0;
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const [column, row] = place(x, y);
      expected(x, y).forEach((value, channel) => {
        const actual = image.data[(row * image.width + column) * 4 + channel];
        largest = Math.max(largest, Math.abs(actual - value));
      });
    }
  }
  t.true(largest <= tolerance, `largest difference is ${largest}`);
}

test.before(async () => {
  await init({
    module: await importWasmModule(
      'node_modules/@jsquash/jxr/codec/dec/jxr_dec.wasm',
    ),
  });
});

test('decodes colours and transparency', async (t) => {
  const image = await decode(await getFixturesImage('test.jxr'));
  t.is(image.width, WIDTH);
  t.is(image.height, HEIGHT);
  t.is(image.data.length, WIDTH * HEIGHT * 4);
  checkPixels(
    t,
    image,
    (x, y) => [...pattern(x, y), y < HEIGHT / 2 ? 1 : 0.5].map((v) => v * 255),
    0.51,
  );
});

test('applies the rotation in the file', async (t) => {
  const image = await decode(await getFixturesImage('rotated.jxr'));
  t.is(image.width, HEIGHT);
  t.is(image.height, WIDTH);
  checkPixels(
    t,
    image,
    (x, y) => [...pattern(x, y), 1].map((v) => v * 255),
    0.51,
    (x, y) => [HEIGHT - 1 - y, WIDTH - 1 - x],
  );
});

test('tone maps HDR images, and ignores alpha that is 0 everywhere', async (t) => {
  const { data } = await decode(await getFixturesImage('hdr.jxr'));
  const offset = (21 * WIDTH + 35) * 4;
  const [red, green, blue, alpha] = data.slice(offset, offset + 4);
  // This light grey is about twice as bright as standard white. Without tone
  // mapping, all three channels would be 255.
  for (const value of [red, green, blue]) {
    t.true(value > 200 && value < 250, `${value}`);
  }
  t.is(alpha, 255);
});

test('bitDepth 32 returns linear values with no tone mapping', async (t) => {
  const image = await decode(await getFixturesImage('hdr.jxr'), {
    bitDepth: 32,
  });
  t.true(image.data instanceof Float32Array);
  t.is(image.data.length, WIDTH * HEIGHT * 4);
  checkPixels(
    t,
    image,
    (x, y) => [...pattern(x, y).map((v) => toLinear(v) * 4), 1],
    0.01,
  );
});

test('bitDepth 32 converts standard images to linear values', async (t) => {
  const image = await decode(await getFixturesImage('rotated.jxr'), {
    bitDepth: 32,
  });
  t.is(image.width, HEIGHT);
  checkPixels(
    t,
    image,
    (x, y) => [...pattern(x, y).map(toLinear), 1],
    0.01,
    (x, y) => [HEIGHT - 1 - y, WIDTH - 1 - x],
  );
});

test('rejects other bit depths', async (t) => {
  const input = await getFixturesImage('test.jxr');
  await t.throwsAsync(decode(input, { bitDepth: 16 as 8 }), {
    instanceOf: TypeError,
  });
});

test('rejects an empty file, garbage bytes and a cut-off file with a decoding error', async (t) => {
  const image = await getFixturesImage('test.jxr');
  for (const input of [
    new ArrayBuffer(0),
    new Uint8Array(100).fill(7).buffer,
    image.slice(0, 200),
  ]) {
    await t.throwsAsync(decode(input), { message: 'Decoding error' });
  }
});
