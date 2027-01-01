import test from 'ava';
import { getFixturesImage } from './utils.js';

import { decode, decodeAnimated, encode, encodeAnimated } from '@jsquash/gif';

// Serial, and first in this file, so no codec has loaded yet

test.serial(
  'encodes without calling init, loading the file next to the package',
  async (t) => {
    const output = await encode({
      data: new Uint8ClampedArray(4 * 8 * 8).fill(128),
      width: 8,
      height: 8,
      colorSpace: 'srgb',
    });
    t.true(output instanceof ArrayBuffer);
    t.true(output.byteLength > 0);
  },
);

test.serial(
  'decodes without calling init, loading the file next to the package',
  async (t) => {
    const output = await decode(await getFixturesImage('test.gif'));
    t.is(output.width, 50);
    t.is(output.height, 50);
  },
);

test.serial('frames stay valid after later calls', async (t) => {
  const data = await getFixturesImage('test-animated.gif');
  const animation = await decodeAnimated(data);
  const before = structuredClone(animation.frames);
  for (let i = 0; i < 5; i += 1) await encodeAnimated(animation);
  t.deepEqual(
    animation.frames.map(({ imageData }) => imageData.data),
    before.map(({ imageData }) => imageData.data),
  );
});
