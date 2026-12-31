import test from 'ava';
import { execFile } from 'node:child_process';
import { cp, mkdtemp, rename, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import { importWasmModule } from './utils.js';

import encode, { init } from '@jsquash/avif/encode.js';

const width = 128;
const height = 128;
const data = new Uint8ClampedArray(4 * width * height);
// Alpha varies too, because it uses a second encoder with its own threads
for (let i = 0; i < data.length; i++) data[i] = (i * 7) % 251;
const image = { data, width, height, colorSpace: 'srgb' as const };

let started = 0;
process.on('worker', () => started++);

// Serial, because the tests share one codec

test.serial('uses no threads by default', async (t) => {
  await encode(image);
  t.is(started, 0);
});

test.serial('init({ threads }) starts the threads once', async (t) => {
  await Promise.all([init({ threads: 2 }), init({ threads: 2 })]);
  t.is(started, 2);
  const first = await encode(image);
  t.true(first.byteLength > 0);

  await init({ threads: 2 });
  const second = await encode(image);
  t.is(started, 2);
  t.deepEqual(new Uint8Array(second), new Uint8Array(first));
});

test.serial('the number of threads cannot change', async (t) => {
  await init({ threads: 2 });
  await t.throwsAsync(init({ threads: 3 }), { message: /already using 2/ });
  t.is(started, 2);
  t.true((await encode(image)) instanceof ArrayBuffer);
});

test.serial('a custom module runs on one thread', async (t) => {
  const module = await importWasmModule(
    'node_modules/@jsquash/avif/codec/enc/avif_enc_simd.wasm',
  );
  await init({ module });
  t.true((await encode(image)) instanceof ArrayBuffer);
  t.is(started, 2);
});

test('idle threads let the process exit', async (t) => {
  const script = `
    import encode, { init } from '@jsquash/avif/encode';
    await init({ threads: 2 });
    const output = await encode(new ImageData(new Uint8ClampedArray(256), 8, 8));
    console.log(output.byteLength > 0);
  `;
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ['--input-type=module', '--eval', script],
    { timeout: 20000 },
  );
  t.is(stdout.trim(), 'true');
});

test('uses at most 64 threads', async (t) => {
  const script = `
    import encode, { init } from '@jsquash/avif/encode';
    let started = 0;
    process.on('worker', () => started++);
    await init({ threads: 65 });
    const output = await encode(new ImageData(new Uint8ClampedArray(256), 8, 8));
    console.log(started, output.byteLength > 0);
  `;
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ['--input-type=module', '--eval', script],
    { timeout: 20000 },
  );
  t.is(stdout.trim(), '64 true');
});

test.serial(
  'init rejects when a thread cannot load, and can try again',
  async (t) => {
    const dir = await mkdtemp(path.join(tmpdir(), 'jsquash-avif-'));
    t.teardown(() => rm(dir, { recursive: true, force: true }));
    await cp('node_modules/@jsquash/avif/', dir, {
      recursive: true,
      dereference: true,
      filter: (source) => path.basename(source) !== 'node_modules',
    });
    const thread = path.join(dir, 'encode-thread.node.js');
    await rename(thread, `${thread}.missing`);
    const copy: typeof import('@jsquash/avif/encode.js') = await import(
      pathToFileURL(path.join(dir, 'encode.node.js')).href
    );

    // `any`, because AVA doesn't recognise an error sent from a worker
    await t.throwsAsync(copy.init({ threads: 2 }), {
      any: true,
      message: /encode-thread/,
    });
    t.true((await copy.default(image)) instanceof ArrayBuffer);

    await rename(`${thread}.missing`, thread);
    await copy.init({ threads: 2 });
    t.true((await copy.default(image)) instanceof ArrayBuffer);
  },
);
