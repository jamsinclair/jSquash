import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import optimise, { init } from '@jsquash/oxipng/optimise.js';

const wasmPath =
  'node_modules/@jsquash/oxipng/codec/pkg/squoosh_oxipng_bg.wasm';

test('optimises without calling init, loading the file next to the package', async (t) => {
  const input = await getFixturesImage('test.png');
  const output = await optimise(input);
  t.true(output instanceof ArrayBuffer);
  t.true(output.byteLength < input.byteLength);
});

test('init() with no options resolves to nothing', async (t) => {
  t.is(await init(), undefined);
});

test('optimise() started during init() waits for it and uses its module', async (t) => {
  const input = await getFixturesImage('test.png');
  const module = await importWasmModule(wasmPath);
  const pending = init({ module });
  const output = optimise(input);
  await pending;
  t.true((await output) instanceof ArrayBuffer);
});

test('init({ module }) accepts bytes', async (t) => {
  const bytes = await import('node:fs/promises').then((fs) =>
    fs.readFile(wasmPath),
  );
  await init({ module: bytes });
  const output = await optimise(await getFixturesImage('test.png'));
  t.true(output instanceof ArrayBuffer);
});
