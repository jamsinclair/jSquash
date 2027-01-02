import test from 'ava';
import { importWasmModule } from './utils.js';

import resize, { initHqx, initMagicKernel, initResize } from '@jsquash/resize';

test('can successfully downsize an image', async (t) => {
  const testImage = {
    data: new Uint8ClampedArray(4 * 100 * 100),
    width: 100,
    height: 100,
    colorSpace: 'srgb' as const,
  };
  const resizeWasmModule = await importWasmModule(
    'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
  );
  await initResize({ module: resizeWasmModule });
  const resizedImage = await resize(testImage, {
    width: 50,
    height: 50,
  });
  t.is(resizedImage.width, 50);
  t.is(resizedImage.width, 50);
  t.is(resizedImage.data.length, 4 * 50 * 50);
});

test('can successfully upscale an image with hqx', async (t) => {
  const testImage = {
    data: new Uint8ClampedArray(4 * 100 * 100),
    width: 100,
    height: 100,
    colorSpace: 'srgb' as const,
  };

  // Setup WASM modules
  const [hqxWasmModule, resizeWasmModule] = await Promise.all([
    importWasmModule(
      'node_modules/@jsquash/resize/lib/hqx/pkg/squooshhqx_bg.wasm',
    ),
    importWasmModule(
      'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
    ),
  ]);
  await Promise.all([
    initHqx({ module: hqxWasmModule }),
    initResize({ module: resizeWasmModule }),
  ]);

  // Upscale image
  const resizedImage = await resize(testImage, {
    width: 200,
    height: 200,
    method: 'hqx',
  });
  t.is(resizedImage.width, 200);
  t.is(resizedImage.width, 200);
  t.is(resizedImage.data.length, 4 * 200 * 200);
});

test('can successfully resize using magic kernel method', async (t) => {
  const testImage = {
    data: new Uint8ClampedArray(4 * 100 * 100),
    width: 100,
    height: 100,
    colorSpace: 'srgb' as const,
  };

  // Setup WASM modules
  const [magicKernelWasmModule, resizeWasmModule] = await Promise.all([
    importWasmModule(
      'node_modules/@jsquash/resize/lib/magic-kernel/pkg/jsquash_magic_kernel_bg.wasm',
    ),
    importWasmModule(
      'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
    ),
  ]);
  await Promise.all([
    initMagicKernel({ module: magicKernelWasmModule }),
    initResize({ module: resizeWasmModule }),
  ]);

  // Upscale image
  const resizedImage = await resize(testImage, {
    width: 200,
    height: 200,
    method: 'magicKernel',
  });
  t.is(resizedImage.width, 200);
  t.is(resizedImage.width, 200);
  t.is(resizedImage.data.length, 4 * 200 * 200);
});

async function initMagicKernelModules() {
  const [magicKernelWasmModule, resizeWasmModule] = await Promise.all([
    importWasmModule(
      'node_modules/@jsquash/resize/lib/magic-kernel/pkg/jsquash_magic_kernel_bg.wasm',
    ),
    importWasmModule(
      'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
    ),
  ]);
  await Promise.all([
    initMagicKernel({ module: magicKernelWasmModule }),
    initResize({ module: resizeWasmModule }),
  ]);
}

function createGreyImage(
  width: number,
  height: number,
  getValue: (x: number, y: number) => number,
) {
  const data = new Uint8ClampedArray(4 * width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const value = getValue(x, y);
      data.set([value, value, value, 255], (y * width + x) * 4);
    }
  }
  return { data, width, height, colorSpace: 'srgb' as const };
}

function getRedChannel(data: Uint8ClampedArray) {
  return Array.from(data).filter((_, i) => i % 4 === 0);
}

test('magicKernelSharp2013 sharpens after upscaling', async (t) => {
  await initMagicKernelModules();

  // A line of 128 above the background makes the output read as kernel / 128.
  const background = 64;
  const line = createGreyImage(16, 1, (x) => background + (x === 8 ? 128 : 0));
  const { data } = await resize(line, {
    width: 32,
    height: 1,
    method: 'magicKernelSharp2013',
  });

  // Expected 2x kernel from https://johncostella.com/magic/#enlarge
  t.deepEqual(
    getRedChannel(data).map((value) => value - background),
    [
      ...new Array(13).fill(0),
      ...[-1, -3, 31, 101, 101, 31, -3, -1],
      ...new Array(11).fill(0),
    ],
  );
});

for (const method of [
  'magicKernelSharp2013',
  'magicKernelSharp2021',
] as const) {
  test(`${method} does not enlarge ringing when upscaling`, async (t) => {
    await initMagicKernelModules();
    const edge = createGreyImage(64, 64, (x) => (x < 32 ? 50 : 200));
    const { data } = await resize(edge, { width: 256, height: 256, method });
    const values = getRedChannel(data);
    t.true(Math.min(...values) >= 49);
    t.true(Math.max(...values) <= 201);
  });

  test(`${method} gives the same result when reducing only width or only height`, async (t) => {
    await initMagicKernelModules();
    const vertical = createGreyImage(64, 64, (x) => (x < 32 ? 50 : 200));
    const horizontal = createGreyImage(64, 64, (_, y) => (y < 32 ? 50 : 200));
    const narrow = await resize(vertical, { width: 32, height: 64, method });
    const short = await resize(horizontal, { width: 64, height: 32, method });

    const row = getRedChannel(narrow.data).slice(0, 32);
    const column = getRedChannel(short.data).filter((_, i) => i % 64 === 0);
    t.deepEqual(column, row);
  });
}

for (const method of [
  'magicKernel',
  'magicKernelSharp2013',
  'magicKernelSharp2021',
] as const) {
  test(`${method} preserves flat colours and opaque alpha`, async (t) => {
    await initMagicKernelModules();
    const flat = createGreyImage(60, 60, () => 128);
    for (const [width, height] of [
      [137, 91],
      [37, 23],
    ]) {
      const { data } = await resize(flat, { width, height, method });
      t.true(data.every((value, i) => value === (i % 4 === 3 ? 255 : 128)));
    }
  });
}

// --- regression tests ------------------------------------------------------

/** A gradient, so any shift in pixel values is detectable. */
function gradientImage(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i += 1) {
    data[i * 4] = i % 256;
    data[i * 4 + 1] = (i * 3) % 256;
    data[i * 4 + 2] = (i * 7) % 256;
    data[i * 4 + 3] = 255;
  }
  return { data, width, height, colorSpace: 'srgb' as const };
}

test("contain fit does not mutate the caller's image", async (t) => {
  await initResize({
    module: await importWasmModule(
      'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
    ),
  });

  // The gradient repeats every 256 pixels, so use a size where the crop does
  // not shift by a multiple of 256, which would hide any mutation.
  const testImage = gradientImage(50, 50);
  const before = Uint8ClampedArray.from(testImage.data);

  // A non-matching aspect ratio forces the crop path.
  await resize(testImage, { width: 32, height: 16, fitMethod: 'contain' });

  t.deepEqual(
    Array.from(testImage.data),
    Array.from(before),
    'resize must not write through to the input ImageData',
  );
});

test('resize reads the correct bytes from an offset view', async (t) => {
  await initResize({
    module: await importWasmModule(
      'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
    ),
  });

  const solid = gradientImage(32, 32);
  solid.data.fill(200);

  // The same pixels, but living part way into a larger allocation - which is
  // what you get from tiling or a pooled buffer.
  const backing = new Uint8ClampedArray(solid.data.length * 2);
  backing.fill(9);
  backing.set(solid.data, solid.data.length);
  const offsetView = {
    data: backing.subarray(solid.data.length),
    width: 32,
    height: 32,
    colorSpace: 'srgb' as const,
  };

  const [fromSolid, fromOffset] = await Promise.all([
    resize(solid, { width: 16, height: 16 }),
    resize(offsetView, { width: 16, height: 16 }),
  ]);

  t.deepEqual(Array.from(fromOffset.data), Array.from(fromSolid.data));
});

test('hqx reads the correct pixels from an unaligned view', async (t) => {
  await Promise.all([
    initHqx({
      module: await importWasmModule(
        'node_modules/@jsquash/resize/lib/hqx/pkg/squooshhqx_bg.wasm',
      ),
    }),
    initResize({
      module: await importWasmModule(
        'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
      ),
    }),
  ]);

  const image = gradientImage(16, 16);
  const backing = new Uint8ClampedArray(image.data.length + 1);
  backing.set(image.data, 1);
  const unaligned = { ...image, data: backing.subarray(1) };
  const options = { width: 32, height: 32, method: 'hqx' as const };

  const expected = await resize(image, options);
  const actual = await resize(unaligned, options);

  t.deepEqual(Array.from(actual.data), Array.from(expected.data));
});

test('contain fit with hqx crops the centre of the image', async (t) => {
  await Promise.all([
    initHqx({
      module: await importWasmModule(
        'node_modules/@jsquash/resize/lib/hqx/pkg/squooshhqx_bg.wasm',
      ),
    }),
    initResize({
      module: await importWasmModule(
        'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
      ),
    }),
  ]);

  // Red | green | blue columns, where only the green should survive the crop
  const testImage = gradientImage(16, 8);
  for (let i = 0; i < 16 * 8; i += 1) {
    const x = i % 16;
    const colour = x < 4 ? [255, 0, 0] : x < 12 ? [0, 255, 0] : [0, 0, 255];
    testImage.data.set(colour, i * 4);
  }

  const result = await resize(testImage, {
    width: 16,
    height: 16,
    method: 'hqx',
    fitMethod: 'contain',
  });

  // Skip the outer columns, where hqx blends in the neighbouring colours
  for (let y = 0; y < 16; y += 1) {
    for (let x = 3; x < 13; x += 1) {
      const i = (y * 16 + x) * 4;
      const [r, g, b] = result.data.subarray(i, i + 3);
      t.true(r < 8 && g > 247 && b < 8, `${x},${y} is ${r},${g},${b}`);
    }
  }
});

// resize 0.8 rejects a zero width or height. The magic kernel methods keep their
// old behaviour: a zero width throws, and a zero height returns an empty image.
for (const method of [
  'triangle',
  'catrom',
  'mitchell',
  'lanczos3',
  'hqx',
] as const) {
  test(`${method} throws for a width or height of 0`, async (t) => {
    await initResize({
      module: await importWasmModule(
        'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
      ),
    });
    await initHqx({
      module: await importWasmModule(
        'node_modules/@jsquash/resize/lib/hqx/pkg/squooshhqx_bg.wasm',
      ),
    });
    const image = gradientImage(16, 16);
    await t.throwsAsync(resize(image, { width: 0, height: 16, method }));
    await t.throwsAsync(resize(image, { width: 16, height: 0, method }));
  });
}

test('magicKernel throws for a width of 0', async (t) => {
  await initMagicKernelModules();
  await t.throwsAsync(
    resize(gradientImage(16, 16), {
      width: 0,
      height: 16,
      method: 'magicKernel',
    }),
  );
});

test('magicKernel returns an empty image for a height of 0', async (t) => {
  await initMagicKernelModules();
  const result = await resize(gradientImage(16, 16), {
    width: 16,
    height: 0,
    method: 'magicKernel',
  });
  t.is(result.data.length, 0);
});

test('throws an error when the image data is too short', async (t) => {
  const image = { width: 50, height: 50, colorSpace: 'srgb' as const };
  await t.throwsAsync(
    resize(
      { ...image, data: new Uint8ClampedArray(4 * 50 * 50 - 1) },
      { width: 25, height: 25 },
    ),
    { instanceOf: TypeError, message: /too short/ },
  );
});
