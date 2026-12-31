import test from 'ava';
import { importWasmModule } from './utils.js';

import resize, { initMagicKernel } from '@jsquash/resize';

// Kept in its own file as AVA runs each file in a separate process. This makes
// sure no other test has already initialised the resize module.
test('magic kernel works without initialising the resize module', async (t) => {
  await initMagicKernel({
    module: await importWasmModule(
      'node_modules/@jsquash/resize/lib/magic-kernel/pkg/jsquash_magic_kernel_bg.wasm',
    ),
  });

  const result = await resize(
    {
      data: new Uint8ClampedArray(4 * 8 * 8),
      width: 8,
      height: 8,
      colorSpace: 'srgb',
    },
    { width: 16, height: 16, method: 'magicKernel' },
  );

  t.is(result.width, 16);
  t.is(result.data.length, 4 * 16 * 16);
});
