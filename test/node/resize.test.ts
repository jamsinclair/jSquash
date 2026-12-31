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
  await initResize(resizeWasmModule);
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
  await Promise.all([initHqx(hqxWasmModule), initResize(resizeWasmModule)]);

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
    initMagicKernel(magicKernelWasmModule),
    initResize(resizeWasmModule),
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
    initMagicKernel(magicKernelWasmModule),
    initResize(resizeWasmModule),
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
