import test from 'ava';
import { deflateSync } from 'node:zlib';
import { importWasmModule, getFixturesImage } from './utils.js';

import optimise, { init } from '@jsquash/oxipng/optimise.js';
import { init as initDecode, decode } from '@jsquash/png/decode.js';

test('can successfully optimise png image', async (t) => {
  const [testImage, optimiseWasmModule] = await Promise.all([
    getFixturesImage('test.png'),
    importWasmModule(
      'node_modules/@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm',
    ),
  ]);
  await init({ module: optimiseWasmModule });
  const optimisedImage = await optimise(testImage);
  t.assert(optimisedImage instanceof ArrayBuffer);
  t.assert(optimisedImage.byteLength < testImage.byteLength);
});

test('can successfully optimise from raw image data and output png image', async (t) => {
  const optimiseWasmModule = await importWasmModule(
    'node_modules/@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm',
  );
  await init({ module: optimiseWasmModule });

  const testRawImageData = new ImageData(
    new Uint8ClampedArray(4 * 50 * 50),
    50,
    50,
  );
  const optimisedImage = await optimise(testRawImageData);
  t.assert(optimisedImage instanceof ArrayBuffer);
});

const oxipngReady = importWasmModule(
  'node_modules/@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm',
).then((module) => init({ module }));

const pngInitModule = () =>
  importWasmModule('node_modules/@jsquash/png/codec/pkg/squoosh_png_bg.wasm');

async function decodePng(png: ArrayBuffer) {
  await initDecode({ module: await pngInitModule() });
  return decode(png);
}

// Byte 25 of the IHDR chunk: 0 grey, 2 RGB, 3 palette, 4 grey+alpha, 6 RGBA
const colourTypeOf = (png: ArrayBuffer) => new Uint8Array(png)[25];
const interlaceOf = (png: ArrayBuffer) => new Uint8Array(png)[28];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(bytes: Uint8Array) {
  let c = 0xffffffff;
  for (const b of bytes) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

// Inserts a chunk straight after IHDR, as an editor would when adding metadata
function insertChunkAfterIhdr(
  png: ArrayBuffer,
  type: string,
  data: Uint8Array,
) {
  const src = new Uint8Array(png);
  const ihdrEnd = 8 + 8 + 13 + 4;
  const chunk = new Uint8Array(12 + data.length);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  chunk.set(new TextEncoder().encode(type), 4);
  chunk.set(data, 8);
  view.setUint32(8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  const out = new Uint8Array(src.length + chunk.length);
  out.set(src.subarray(0, ihdrEnd), 0);
  out.set(chunk, ihdrEnd);
  out.set(src.subarray(ihdrEnd), ihdrEnd + chunk.length);
  return out.buffer;
}

const pixelsOf = (image: ImageData) => Array.from(image.data);

const fixturePixelCases = [
  'test-rgb.png',
  'test-grayscale.png',
  'test-grayscale-alpha.png',
  'test-rgb-16bit.png',
  'test-grayscale-16bit.png',
  'test-grayscale-alpha-16bit.png',
];

for (const fixture of fixturePixelCases) {
  test(`keeps decoded pixels for ${fixture}`, async (t) => {
    await oxipngReady;
    const input = await getFixturesImage(fixture);
    await init({
      module: await importWasmModule(
        'node_modules/@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm',
      ),
    });
    const output = await optimise(input);
    const before = await decodePng(input);
    const after = await decodePng(output);
    t.is(after.width, before.width);
    t.is(after.height, before.height);
    t.deepEqual(pixelsOf(after), pixelsOf(before));
  });
}

// Builds an 8-bit palette PNG (colour type 3) from indexed rows
function makePalettePng(
  width: number,
  height: number,
  palette: number[][],
  index: (x: number, y: number) => number,
) {
  const chunk = (type: string, data: Uint8Array) => {
    const out = new Uint8Array(12 + data.length);
    const view = new DataView(out.buffer);
    view.setUint32(0, data.length);
    out.set(new TextEncoder().encode(type), 4);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
    return out;
  };
  const ihdr = new Uint8Array(13);
  const ihdrView = new DataView(ihdr.buffer);
  ihdrView.setUint32(0, width);
  ihdrView.setUint32(4, height);
  ihdr.set([8, 3, 0, 0, 0], 8);
  const rows = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) rows[y * (width + 1) + 1 + x] = index(x, y);
  }
  const plte = new Uint8Array(palette.flat());
  const parts = [
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('PLTE', plte),
    chunk('IDAT', new Uint8Array(deflateSync(rows))),
    chunk('IEND', new Uint8Array(0)),
  ];
  const out = new Uint8Array(parts.reduce((n, part) => n + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out.buffer;
}

test('keeps palette input as a palette PNG with the same pixels', async (t) => {
  await oxipngReady;
  const palette = [
    [255, 0, 0],
    [0, 255, 0],
    [0, 0, 255],
    [255, 255, 255],
  ];
  const input = makePalettePng(16, 16, palette, (x, y) => (x * 3 + y) % 4);
  t.is(colourTypeOf(input), 3);
  const output = await optimise(input);
  t.is(colourTypeOf(output), 3);
  const before = await decodePng(input);
  const after = await decodePng(output);
  t.deepEqual(pixelsOf(after), pixelsOf(before));
});

test('interlace option writes an Adam7 interlaced PNG', async (t) => {
  await oxipngReady;
  const input = await getFixturesImage('test-rgb.png');
  const interlaced = await optimise(input, { interlace: true });
  t.is(interlaceOf(interlaced), 1);
  const before = await decodePng(input);
  const after = await decodePng(interlaced);
  t.deepEqual(pixelsOf(after), pixelsOf(before));

  const plain = await optimise(input, { interlace: false });
  t.is(interlaceOf(plain), 0);
});

test('does not throw on a PNG with a caBX chunk', async (t) => {
  await oxipngReady;
  const input = await getFixturesImage('test.png');
  const withCaBX = insertChunkAfterIhdr(
    input,
    'caBX',
    new TextEncoder().encode('jumbf-manifest-placeholder'),
  );
  const output = await optimise(withCaBX);
  const before = await decodePng(input);
  const after = await decodePng(output);
  t.deepEqual(pixelsOf(after), pixelsOf(before));
});

test('throws an error when the image data is too short', async (t) => {
  await oxipngReady;
  const image = new ImageData(new Uint8ClampedArray(4 * 50 * 50 - 1), 50, 50);
  await t.throwsAsync(optimise(image), {
    instanceOf: TypeError,
    message: /too short/,
  });
});
