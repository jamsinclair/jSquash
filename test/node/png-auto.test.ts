import test from 'ava';
import { getFixturesImage } from './utils.js';

import decode from '@jsquash/png/decode.js';
import encode from '@jsquash/png/encode.js';

const image = {
  data: new Uint8ClampedArray(4 * 8 * 8).fill(128),
  width: 8,
  height: 8,
  colorSpace: 'srgb' as const,
};

// Serial, and first in this file, so no codec has loaded yet

test.serial(
  'encodes without calling init, loading the file next to the package',
  async (t) => {
    const output = await encode(image);
    t.true(output instanceof ArrayBuffer);
    t.true(output.byteLength > 0);
  },
);

test.serial(
  'decodes without calling init, loading the file next to the package',
  async (t) => {
    const output = await decode(await getFixturesImage('test.png'));
    t.is(output.width, 50);
    t.is(output.height, 50);
  },
);

test.serial(
  '16-bit pixels from decode are still there after a much larger decode',
  async (t) => {
    const kept = await decode(await getFixturesImage('test-16bit.png'), {
      bitDepth: 16,
    });
    const before = kept.data.slice();
    t.false('free' in kept);

    const width = 1500;
    const height = 1500;
    const pixels = new Uint8ClampedArray(4 * width * height);
    for (let i = 0; i < pixels.length; i += 1) pixels[i] = i % 251;
    const large = await encode({
      data: pixels,
      width,
      height,
      colorSpace: 'srgb',
    });
    const decoded = await decode(large);
    t.is(decoded.width, width);
    t.is(decoded.height, height);
    t.is(decoded.data.length, 4 * width * height);
    await decode(large, { bitDepth: 16 });

    t.is(kept.width, 50);
    t.is(kept.height, 50);
    t.is(kept.data.length, 4 * 50 * 50);
    t.deepEqual(kept.data, before);
    t.deepEqual(structuredClone(kept).data, before);
  },
);
