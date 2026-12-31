import test from 'ava';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { getFixturesImage } from './utils.js';

import optimise, { init } from '@jsquash/oxipng/optimise.js';

// Serial, because the tests share one codec

test.serial('init({ threads }) rejects bad options', async (t) => {
  for (const threads of [0, -1, 1.5, NaN]) {
    await t.throwsAsync(init({ threads }), { instanceOf: TypeError });
  }
  await t.throwsAsync(init({ threads: 2, module: new Uint8Array(8) }), {
    instanceOf: TypeError,
  });
});

test.serial(
  'threads give the same file as one thread, and start once',
  async (t) => {
    let started = 0;
    process.on('worker', () => started++);

    const input = await getFixturesImage('test-rgb.png');
    const single = await optimise(input, { level: 4 });
    t.is(started, 0);

    await init({ threads: 2 });
    t.is(started, 2);
    const threaded = await optimise(input, { level: 4 });
    t.deepEqual(new Uint8Array(threaded), new Uint8Array(single));

    await init({ threads: 2 });
    t.is(started, 2);
  },
);

test.serial('the number of threads cannot change', async (t) => {
  await init({ threads: 2 });
  await t.throwsAsync(init({ threads: 3 }), { message: /already using 2/ });
  const output = await optimise(await getFixturesImage('test.png'));
  t.true(output instanceof ArrayBuffer);
});

test('idle threads let the process exit', async (t) => {
  const script = `
    import { init, optimise } from '@jsquash/oxipng';
    await init({ threads: 2 });
    const output = await optimise(new ImageData(new Uint8ClampedArray(256), 8, 8));
    console.log(output.byteLength > 0);
  `;
  const { stdout } = await promisify(execFile)(
    process.execPath,
    ['--input-type=module', '--eval', script],
    { timeout: 20000 },
  );
  t.is(stdout.trim(), 'true');
});
