import test from 'ava';
import { importWasmModule } from './utils.js';

import resize, { initResize } from '@jsquash/resize';

// Kept in its own file as AVA runs each file in a separate process, so these
// tests see no init call from another file. Serial tests run before the rest.

function createImage(width: number, height: number) {
  return {
    data: new Uint8ClampedArray(width * height * 4).fill(128),
    width,
    height,
    colorSpace: 'srgb' as const,
  };
}

test.serial(
  'resize starts while initResize({ module }) is still loading',
  async (t) => {
    const module = await importWasmModule(
      'node_modules/@jsquash/resize/lib/resize/pkg/squoosh_resize_bg.wasm',
    );
    const pending = initResize({ module });
    const output = resize(createImage(100, 100), { width: 50, height: 50 });
    await pending;
    const result = await output;
    t.is(result.data.length, 4 * 50 * 50);
  },
);

test('lanczos3 loads the resize Wasm without init', async (t) => {
  const result = await resize(createImage(100, 100), {
    width: 50,
    height: 50,
    method: 'lanczos3',
  });
  t.is(result.width, 50);
  t.is(result.data.length, 4 * 50 * 50);
});

test('hqx loads the hqx and resize Wasm without init', async (t) => {
  const result = await resize(createImage(100, 100), {
    width: 200,
    height: 200,
    method: 'hqx',
  });
  t.is(result.width, 200);
  t.is(result.data.length, 4 * 200 * 200);
});

test('magicKernel loads the magic kernel Wasm without init', async (t) => {
  const result = await resize(createImage(100, 100), {
    width: 200,
    height: 200,
    method: 'magicKernel',
  });
  t.is(result.width, 200);
  t.is(result.data.length, 4 * 200 * 200);
});
