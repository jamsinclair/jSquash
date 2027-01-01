import test from 'ava';
import { getFixturesImage } from './utils.js';

import * as gif from '@jsquash/gif';
import {
  decode,
  decodeAnimated,
  encode,
  encodeAnimated,
  isAnimated,
} from '@jsquash/webp';

const RED = [255, 0, 0, 255];
const GREEN = [0, 255, 0, 255];
const BLUE = [0, 0, 255, 255];
const CLEAR = [0, 0, 0, 0];

const lossless = { lossless: 1, exact: 1 };

function createImage(pixels: number[][], width = pixels.length): ImageData {
  return {
    data: new Uint8ClampedArray(pixels.flat()),
    width,
    height: pixels.length / width,
    colorSpace: 'srgb',
  };
}

const toPixels = (image: ImageData) =>
  Array.from({ length: image.data.length / 4 }, (_, i) =>
    Array.from(image.data.slice(i * 4, i * 4 + 4)),
  );

const bytes = (value: number, length: number) =>
  Array.from({ length }, (_, i) => Math.floor(value / 256 ** i) % 256);

const chunk = (name: string, data: number[]) => [
  ...Buffer.from(name),
  ...bytes(data.length, 4),
  ...data,
  ...(data.length % 2 ? [0] : []),
];

interface RawFrame {
  pixels: number[][];
  /** Even numbers only. */
  left?: number;
  duration?: number;
  clearAfter?: boolean;
  overwrite?: boolean;
}

// Writes the container by hand, so the decoder is not only tested on what our
// encoder writes
async function createWebP(
  width: number,
  height: number,
  frames: RawFrame[],
  loopCount = 0,
): Promise<ArrayBuffer> {
  const body = [...Buffer.from('WEBP')];
  body.push(
    ...chunk('VP8X', [
      ...[0x12, 0, 0, 0],
      ...bytes(width - 1, 3),
      ...bytes(height - 1, 3),
    ]),
  );
  // An opaque background colour, which browsers and the decoder ignore
  body.push(...chunk('ANIM', [9, 9, 9, 255, ...bytes(loopCount, 2)]));
  for (const frame of frames) {
    const { pixels, left = 0, duration = 50, clearAfter, overwrite } = frame;
    const still = await encode(createImage(pixels), lossless);
    body.push(
      ...chunk('ANMF', [
        ...bytes(left / 2, 3),
        ...bytes(0, 3),
        ...bytes(pixels.length - 1, 3),
        ...bytes(0, 3),
        ...bytes(duration, 3),
        (overwrite ? 2 : 0) | (clearAfter ? 1 : 0),
        ...new Uint8Array(still, 12),
      ]),
    );
  }
  return new Uint8Array(chunk('RIFF', body)).buffer;
}

const sum = (frames: readonly { duration: number }[]) =>
  frames.reduce((total, { duration }) => total + duration, 0);

test('decodes an animation', async (t) => {
  const data = await getFixturesImage('test-animated.webp');
  const { frames, loopCount } = await decodeAnimated(data);
  t.is(frames.length, 3);
  t.is(loopCount, 0);
  for (const { imageData, duration } of frames) {
    t.is(imageData.width, 100);
    t.is(imageData.height, 100);
    t.is(imageData.data.length, 4 * 100 * 100);
    t.is(duration, 500);
  }
  t.notDeepEqual(frames[0].imageData.data, frames[2].imageData.data);
});

test('decode returns the first frame of an animation', async (t) => {
  const data = await getFixturesImage('test-animated.webp');
  const { frames } = await decodeAnimated(data);
  t.deepEqual(await decode(data), frames[0].imageData);

  // The first frame can be smaller than the image
  const small = await createWebP(3, 1, [{ pixels: [RED], left: 2 }]);
  t.deepEqual(toPixels(await decode(small)), [CLEAR, CLEAR, RED]);
});

test('decodeAnimated returns one frame for a still image', async (t) => {
  const data = await getFixturesImage('test.webp');
  const { frames, loopCount } = await decodeAnimated(data);
  t.is(frames.length, 1);
  t.is(loopCount, 1);
  t.deepEqual(frames[0].imageData, await decode(data));
});

test('isAnimated tells animations from still images', async (t) => {
  t.true(await isAnimated(await getFixturesImage('test-animated.webp')));
  t.false(await isAnimated(await getFixturesImage('test.webp')));
  t.false(await isAnimated(await createWebP(1, 1, [{ pixels: [RED] }])));
});

test('draws frames over, or in place of, the ones before', async (t) => {
  const first = { pixels: [RED, RED, RED] };
  const last = { pixels: [CLEAR] };
  const cases: [Partial<RawFrame>, number[][], number[][]][] = [
    [{}, [RED, RED, GREEN], [RED, RED, GREEN]],
    [{ overwrite: true }, [RED, RED, GREEN], [RED, RED, GREEN]],
    [{ clearAfter: true }, [RED, RED, GREEN], [RED, RED, CLEAR]],
    [{ pixels: [CLEAR] }, [RED, RED, RED], [RED, RED, RED]],
    [
      { pixels: [CLEAR], overwrite: true },
      [RED, RED, CLEAR],
      [RED, RED, CLEAR],
    ],
  ];
  for (const [middle, second, third] of cases) {
    const webp = await createWebP(3, 1, [
      first,
      { pixels: [GREEN], left: 2, ...middle },
      last,
    ]);
    const { frames } = await decodeAnimated(webp);
    t.deepEqual(
      frames.map(({ imageData }) => toPixels(imageData)),
      [[RED, RED, RED], second, third],
    );
  }
});

test('reads each duration and the loop count', async (t) => {
  const durations = [0, 1, 40, 16777215];
  for (const loops of [0, 1, 5, 65535]) {
    const webp = await createWebP(
      1,
      1,
      durations.map((duration) => ({ pixels: [RED], duration })),
      loops,
    );
    const { frames, loopCount } = await decodeAnimated(webp);
    t.is(loopCount, loops);
    t.deepEqual(
      frames.map(({ duration }) => duration),
      durations,
    );
  }
});

test('maxPixels limits the image size, and you can raise it', async (t) => {
  const frame = { pixels: [RED] };
  const under = await createWebP(3500, 3500, [frame]);
  t.is((await decodeAnimated(under)).frames[0].imageData.width, 3500);

  const over = await createWebP(4000, 4000, [frame]);
  await t.throwsAsync(() => decodeAnimated(over), {
    instanceOf: Error,
    message:
      'Could not decode the WebP: the image is 4000x4000, which is over the limit of 12500000 pixels. Pass a higher maxPixels to decode it.',
  });
  const { frames } = await decodeAnimated(over, { maxPixels: Infinity });
  t.is(frames[0].imageData.data.length, 4 * 4000 * 4000);
  t.false(await isAnimated(over));

  for (const maxPixels of [0, -1, NaN, null, '100']) {
    await t.throwsAsync(
      () => decodeAnimated(under, { maxPixels: maxPixels as number }),
      { instanceOf: TypeError, message: /maxPixels must be a number above 0/ },
    );
  }
});

test('bad input throws and later calls still work', async (t) => {
  const animation = await getFixturesImage('test-animated.webp');
  const still = await getFixturesImage('test.webp');
  const broken = animation.slice(0);
  new Uint8Array(broken).fill(0, broken.byteLength - 440);
  const inputs = [
    new ArrayBuffer(0),
    new ArrayBuffer(3),
    await getFixturesImage('test.png'),
    animation.slice(0, -1),
    still.slice(0, still.byteLength / 2),
    await createWebP(1, 1, []),
    // Too big for memory
    await createWebP(65535, 65535, [{ pixels: [RED] }]),
  ];
  for (const input of [...inputs, broken]) {
    await t.throwsAsync(() => decodeAnimated(input, { maxPixels: Infinity }), {
      message: 'Decoding error',
    });
  }
  for (const input of inputs) {
    await t.throwsAsync(() => decode(input), { message: 'Decoding error' });
  }
  for (const input of inputs.slice(0, 5)) {
    await t.throwsAsync(() => isAnimated(input), { message: 'Decoding error' });
  }
  t.is((await decodeAnimated(animation)).frames.length, 3);
});

test('an animation survives a round trip', async (t) => {
  // Covers adding, changing, erasing and emptying a frame, and part opacity
  const images = [
    [RED, CLEAR, CLEAR, GREEN],
    [RED, BLUE, CLEAR, GREEN],
    [CLEAR, BLUE, GREEN, GREEN],
    [CLEAR, CLEAR, CLEAR, CLEAR],
    [RED, [9, 99, 199, 128], CLEAR, BLUE],
    [RED, [9, 99, 199, 64], CLEAR, CLEAR],
  ];
  const frames = images.map((pixels, i) => ({
    imageData: createImage(pixels, 2),
    duration: 5 + i * 31,
  }));
  for (const loopCount of [0, 1, 2, 65535]) {
    const webp = await encodeAnimated({ frames, loopCount }, lossless);
    t.true(webp instanceof ArrayBuffer);
    t.true(await isAnimated(webp));
    const output = await decodeAnimated(webp);
    t.is(output.loopCount, loopCount);
    t.deepEqual(
      output.frames.map(({ imageData }) => toPixels(imageData)),
      images,
    );
    t.deepEqual(
      output.frames.map(({ duration }) => duration),
      frames.map(({ duration }) => duration),
    );
  }
  const { loopCount } = await decodeAnimated(await encodeAnimated({ frames }));
  t.is(loopCount, 0);
});

test('converts between GIF and WebP', async (t) => {
  const data = await getFixturesImage('test-animated.gif');
  const source = await gif.decodeAnimated(data);
  const webp = await decodeAnimated(await encodeAnimated(source, lossless));
  t.deepEqual(webp, source);
  const back = await gif.decodeAnimated(await gif.encodeAnimated(webp));
  t.deepEqual(back, source);
});

test('spreads rounding over the frames', async (t) => {
  const frames = Array.from({ length: 24 }, (_, i) => ({
    imageData: createImage([i % 2 ? RED : BLUE]),
    duration: 1000 / 24,
  }));
  const output = await decodeAnimated(await encodeAnimated({ frames }));
  t.is(output.frames.length, 24);
  t.is(sum(output.frames), 1000);
});

test('joins equal frames and keeps the total time', async (t) => {
  const frames = [RED, RED, BLUE].map((pixel, i) => ({
    imageData: createImage([pixel]),
    duration: 100 * (i + 1),
  }));
  const output = await decodeAnimated(
    await encodeAnimated({ frames }, lossless),
  );
  t.deepEqual(
    output.frames.map(({ duration }) => duration),
    [300, 300],
  );
});

test('encodes frames with no duration', async (t) => {
  const frames = [RED, BLUE, GREEN].map((pixel) => ({
    imageData: createImage([pixel]),
    duration: 0,
  }));
  const output = await decodeAnimated(
    await encodeAnimated({ frames }, lossless),
  );
  t.deepEqual(
    output.frames.map(({ imageData }) => toPixels(imageData)),
    [[RED], [BLUE], [GREEN]],
  );
});

test('one frame makes a still image', async (t) => {
  const frames = [{ imageData: createImage([RED, CLEAR]), duration: 100 }];
  const webp = await encodeAnimated({ frames, loopCount: 3 }, lossless);
  t.false(await isAnimated(webp));
  t.deepEqual(toPixels(await decode(webp)), [RED, CLEAR]);
});

test('encodes pixels that are a view into a larger buffer', async (t) => {
  const data = new Uint8ClampedArray([...BLUE, ...RED, ...GREEN, ...BLUE]);
  const view = { ...createImage([RED, GREEN]), data: data.subarray(4, 12) };
  const frames = [view, createImage([BLUE, BLUE])].map((imageData) => ({
    imageData,
    duration: 100,
  }));
  const output = await decodeAnimated(
    await encodeAnimated({ frames }, lossless),
  );
  t.deepEqual(toPixels(output.frames[0].imageData), [RED, GREEN]);
});

test('uses the encode options', async (t) => {
  const size = 64;
  const frames = [0, 80].map((shift) => ({
    imageData: createImage(
      Array.from({ length: size * size }, (_, i) => [
        ((i % size) * 4 + shift) % 256,
        (Math.floor(i / size) * 4) % 256,
        (i * 3) % 256,
        255,
      ]),
      size,
    ),
    duration: 100,
  }));
  const getSize = async (options?: Parameters<typeof encodeAnimated>[1]) =>
    (await encodeAnimated({ frames }, options)).byteLength;
  const high = await getSize({ quality: 90 });
  t.true((await getSize({ quality: 20 })) < high);
  t.true((await getSize({ quality: 90, qmax: 40 })) < high);
  await t.throwsAsync(() => getSize({ quality: 101 }), {
    message: 'Encoding error.',
  });
  t.is(await getSize({ quality: 90 }), high);
});

test('encodeAnimated explains what is wrong with its input', async (t) => {
  const imageData = createImage([RED]);
  const frame = { imageData, duration: 100 };
  const wide = {
    ...imageData,
    data: new Uint8ClampedArray(4 * 16384),
    width: 16384,
  };
  const cases: [unknown, RegExp][] = [
    [{ frames: [] }, /at least one frame/],
    [[frame], /at least one frame/],
    [{ frames: [{ imageData }] }, /Frame 0 needs a duration/],
    [{ frames: [frame], loopCount: 65536 }, /loopCount/],
    [
      { frames: [frame, { ...frame, imageData: createImage([RED, RED]) }] },
      /Frame 0 is 1x1 and frame 1 is 2x1/,
    ],
    [
      { frames: [frame, { imageData, duration: 16777216 }] },
      /up to 16777215ms, and frame 1 lasts 16777216ms/,
    ],
    [
      { frames: [{ ...frame, imageData: wide }] },
      /1x1 to 16383x16383, and this image is 16384x1/,
    ],
  ];
  for (const [input, message] of cases) {
    await t.throwsAsync(
      () => encodeAnimated(input as Parameters<typeof encodeAnimated>[0]),
      { instanceOf: TypeError, message },
    );
  }
});
