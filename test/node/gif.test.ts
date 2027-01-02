import test from 'ava';
import { getFixturesImage } from './utils.js';

import decode, { decodeAnimated, isAnimated } from '@jsquash/gif/decode.js';
import encode, { encodeAnimated } from '@jsquash/gif/encode.js';

const RED = [255, 0, 0, 255];
const GREEN = [0, 255, 0, 255];
const BLUE = [0, 0, 255, 255];
const CLEAR = [0, 0, 0, 0];

const KEEP = 1;
const BACKGROUND = 2;
const PREVIOUS = 3;

interface RawFrame {
  /** Palette indexes: 0 red, 1 green, 2 blue, 3 transparent. */
  pixels: number[];
  width: number;
  left?: number;
  dispose?: number;
  /** In hundredths of a second. */
  delay?: number;
}

const word = (value: number) => [value & 255, value >> 8];

// Writes GIFs by hand, so the decoder is not only tested on what our encoder writes
function createGif(
  width: number,
  height: number,
  frames: RawFrame[],
  { extensions = [] as number[], trailer = [0x3b] } = {},
): ArrayBuffer {
  const bytes = [...Buffer.from('GIF89a'), ...word(width), ...word(height)];
  bytes.push(0x91, 0, 0);
  bytes.push(255, 0, 0, 0, 255, 0, 0, 0, 255, 9, 9, 9);
  bytes.push(...extensions);
  for (const frame of frames) {
    const { pixels, left = 0, dispose = KEEP, delay = 5 } = frame;
    const flags = (dispose << 2) | 1;
    bytes.push(0x21, 0xf9, 4, flags, ...word(delay), 3, 0);
    bytes.push(0x2c, ...word(left), 0, 0, ...word(frame.width));
    bytes.push(...word(pixels.length / frame.width), 0);
    // A clear code before each pixel keeps every code 3 bits long
    const codes = pixels.reduce<number[]>((all, p) => [...all, 4, p], []);
    const bits = [...codes, 5]
      .map((code) => code.toString(2).padStart(3, '0'))
      .reverse()
      .join('');
    const data: number[] = [];
    for (let end = bits.length; end > 0; end -= 8) {
      data.push(parseInt(bits.slice(Math.max(0, end - 8), end), 2));
    }
    bytes.push(2, data.length, ...data, 0);
  }
  bytes.push(...trailer);
  return new Uint8Array(bytes).buffer;
}

const loopExtension = (repeats: number) => [
  ...[0x21, 0xff, 11, ...Buffer.from('NETSCAPE2.0')],
  ...[3, 1, ...word(repeats), 0],
];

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

const still: RawFrame = { pixels: [0, 1], width: 2 };

test('decodes a still image', async (t) => {
  const image = await decode(await getFixturesImage('test.gif'));
  t.is(image.width, 50);
  t.is(image.height, 50);
  t.is(image.data.length, 4 * 50 * 50);
  t.true(image.data instanceof Uint8ClampedArray);
});

test('decodes an animation', async (t) => {
  const data = await getFixturesImage('test-animated.gif');
  const { frames, loopCount } = await decodeAnimated(data);
  t.is(frames.length, 4);
  t.is(loopCount, 3);
  for (const { imageData, duration } of frames) {
    t.is(imageData.width, 50);
    t.is(imageData.height, 50);
    t.is(duration, 200);
  }
  t.notDeepEqual(frames[0].imageData.data, frames[3].imageData.data);
  t.deepEqual((await decode(data)).data, frames[0].imageData.data);
});

test('decodeAnimated returns one frame for a still image', async (t) => {
  const { frames } = await decodeAnimated(await getFixturesImage('test.gif'));
  t.is(frames.length, 1);
});

test('isAnimated tells animations from still images', async (t) => {
  t.true(await isAnimated(await getFixturesImage('test-animated.gif')));
  t.false(await isAnimated(await getFixturesImage('test.gif')));
});

test('frames are plain objects that survive structuredClone', async (t) => {
  const { frames } = await decodeAnimated(createGif(2, 1, [still]));
  const [clone] = structuredClone(frames);
  t.is(clone.duration, 50);
  t.deepEqual(clone.imageData.data, frames[0].imageData.data);
});

test('applies each way to dispose of a frame', async (t) => {
  const first = { pixels: [0, 0, 0], width: 3 };
  const last = { pixels: [3], width: 1 };
  const cases: [number, number[][]][] = [
    [KEEP, [RED, GREEN, RED]],
    [BACKGROUND, [RED, CLEAR, RED]],
    [PREVIOUS, [RED, RED, RED]],
  ];
  for (const [dispose, expected] of cases) {
    const middle = { pixels: [1], width: 1, left: 1, dispose };
    const gif = createGif(3, 1, [first, middle, last]);
    const { frames } = await decodeAnimated(gif);
    t.deepEqual(toPixels(frames[1].imageData), [RED, GREEN, RED]);
    t.deepEqual(toPixels(frames[2].imageData), expected);
  }
});

test('cuts off frames that go past the edge of the image', async (t) => {
  const gif = createGif(2, 1, [
    { pixels: [0, 1, 2, 2], width: 2, left: 1 },
    { pixels: [2], width: 1, left: 9 },
  ]);
  const { frames } = await decodeAnimated(gif);
  t.deepEqual(toPixels(frames[0].imageData), [CLEAR, RED]);
  t.deepEqual(toPixels(frames[1].imageData), [CLEAR, RED]);
});

test('plays delays of 10ms or less at 100ms, as browsers do', async (t) => {
  const delays = [0, 1, 2, 10];
  const gif = createGif(
    2,
    1,
    delays.map((delay) => ({ ...still, delay })),
  );
  const { frames } = await decodeAnimated(gif);
  t.deepEqual(
    frames.map(({ duration }) => duration),
    [100, 100, 20, 100],
  );
});

test('loopCount is the total number of plays', async (t) => {
  const load = async (extensions: number[]) =>
    (await decodeAnimated(createGif(2, 1, [still], { extensions }))).loopCount;
  t.is(await load([]), 1);
  t.is(await load(loopExtension(0)), 0);
  t.is(await load(loopExtension(4)), 5);
  t.is(await load(loopExtension(65535)), 65535);
});

test('keeps the frames before the damage in a broken file', async (t) => {
  const noTrailer = createGif(2, 1, [still, still], { trailer: [] });
  t.is((await decodeAnimated(noTrailer)).frames.length, 2);

  const cut = noTrailer.slice(0, -4);
  t.is((await decodeAnimated(cut)).frames.length, 1);
  t.is((await decode(cut)).width, 2);
});

test('decodes files with empty extension blocks', async (t) => {
  const gif = createGif(2, 1, [still], { extensions: [0x21, 0xfe, 0] });
  t.deepEqual(toPixels(await decode(gif)), [RED, GREEN]);
});

test('maxPixels limits the image size, and you can raise it', async (t) => {
  // 12.25 and 16 megapixels, either side of the default limit
  const [under, over] = [3500, 4000].map((size) =>
    createGif(size, size, [still]),
  );
  t.is((await decode(under)).width, 3500);
  for (const call of [decode, decodeAnimated]) {
    await t.throwsAsync(() => call(over), {
      instanceOf: Error,
      message:
        'Could not decode the GIF: the image is 4000x4000, which is over the limit of 12500000 pixels. Pass a higher maxPixels to decode it.',
    });
  }
  t.is((await decode(over, { maxPixels: 4000 * 4000 })).width, 4000);
  const { frames } = await decodeAnimated(over, { maxPixels: Infinity });
  t.is(frames[0].imageData.data.length, 4 * 4000 * 4000);

  const small = createGif(2, 1, [still]);
  t.is((await decode(small, { maxPixels: 2 })).width, 2);
  await t.throwsAsync(() => decode(small, { maxPixels: 1 }), {
    message: /over the limit of 1 pixels/,
  });
  t.false(await isAnimated(over));
});

test('maxPixels also limits frames that are larger than the image', async (t) => {
  const large = { pixels: Array(20).fill(0), width: 20 };
  for (const frames of [[large], [still, large]]) {
    const gif = createGif(2, 1, frames);
    await t.throwsAsync(() => decodeAnimated(gif, { maxPixels: 10 }), {
      message: /a frame is 20x1, which is over the limit of 10 pixels/,
    });
    t.is((await decodeAnimated(gif)).frames.length, frames.length);
  }
});

test('maxPixels does not count metadata', async (t) => {
  const block = [200, ...Array(200).fill(32)];
  const profile = [0x21, 0xff, 11, ...Buffer.from('ICCRGBG1012')];
  const extensions = [...profile, ...block, ...block, 0];
  const gif = createGif(2, 1, [still], { extensions });
  t.is((await decode(gif, { maxPixels: 2 })).width, 2);
});

test('maxPixels must be a number above 0', async (t) => {
  const gif = createGif(2, 1, [still]);
  for (const maxPixels of [0, -1, NaN, null, '100']) {
    await t.throwsAsync(
      () => decode(gif, { maxPixels: maxPixels as unknown as number }),
      { instanceOf: TypeError, message: /maxPixels must be a number above 0/ },
    );
  }
  t.is((await decode(gif, { maxPixels: undefined })).width, 2);
});

test('an image too big for memory gives an error, even with no limit', async (t) => {
  for (const size of [32768, 65535]) {
    const gif = createGif(size, size, [still]);
    await t.throwsAsync(() => decode(gif, { maxPixels: Infinity }), {
      message: /needs too much memory/,
    });
  }
  t.is((await decode(createGif(2, 1, [still]))).width, 2);
});

test('bad input gives a clear error and later calls still work', async (t) => {
  const inputs = [
    new ArrayBuffer(0),
    new ArrayBuffer(3),
    await getFixturesImage('test.png'),
    createGif(2, 1, []),
    createGif(0, 0, [still]),
    createGif(65535, 65535, [still]),
    createGif(32768, 32768, [still]),
  ];
  for (const input of inputs) {
    for (const call of [decode, decodeAnimated]) {
      await t.throwsAsync(() => call(input), {
        instanceOf: Error,
        message: /^Could not decode the GIF: /,
      });
    }
  }
  await t.throwsAsync(() => isAnimated(new ArrayBuffer(3)), {
    message: /^Could not decode the GIF: /,
  });
  t.deepEqual(toPixels(await decode(createGif(2, 1, [still]))), [RED, GREEN]);
});

test('encodes a still image that decodes to the same pixels', async (t) => {
  const pixels = [RED, GREEN, BLUE, CLEAR];
  const gif = await encode(createImage(pixels, 2));
  t.true(gif instanceof ArrayBuffer);
  t.false(await isAnimated(gif));
  t.deepEqual(toPixels(await decode(gif)), pixels);
});

test('makes pixels under 50% opacity transparent, and others opaque', async (t) => {
  const gif = await encode(
    createImage([
      [9, 9, 9, 127],
      [9, 9, 9, 128],
    ]),
  );
  t.deepEqual(toPixels(await decode(gif)), [CLEAR, [9, 9, 9, 255]]);
});

test('encodes pixels that are a view into a larger buffer', async (t) => {
  const data = new Uint8ClampedArray([...BLUE, ...RED, ...GREEN, ...BLUE]);
  const view = data.subarray(4, 12);
  const image = { ...createImage([RED, GREEN]), data: view };
  t.deepEqual(toPixels(await decode(await encode(image))), [RED, GREEN]);
});

test('keeps opaque pixels opaque when it has to reduce the colours', async (t) => {
  const size = 64;
  const pixels = Array.from({ length: size * size }, (_, i) => {
    const [x, y] = [i % size, Math.floor(i / size)];
    // One transparent pixel, in a dark image that it could be mixed up with
    return i === 0 ? CLEAR : [x, y, (x * y) % 64, 255];
  });
  const image = await decode(await encode(createImage(pixels, size)));
  const output = toPixels(image);
  t.deepEqual(output[0], CLEAR);
  t.true(output.slice(1).every((pixel) => pixel[3] === 255));
  const error = output.slice(1).reduce((sum, [r, g], i) => {
    const [x, y] = pixels[i + 1];
    return sum + Math.abs(r - x) + Math.abs(g - y);
  }, 0);
  t.true(error / output.length / 2 < 8);
});

test('an animation survives a round trip', async (t) => {
  // Covers adding, changing, erasing, repeating and emptying a frame
  const images = [
    [RED, CLEAR, CLEAR, GREEN],
    [RED, BLUE, CLEAR, GREEN],
    [CLEAR, BLUE, GREEN, GREEN],
    [CLEAR, BLUE, GREEN, GREEN],
    [CLEAR, CLEAR, CLEAR, CLEAR],
    [RED, RED, CLEAR, BLUE],
    [RED, RED, CLEAR, CLEAR],
  ];
  const frames = images.map((pixels, i) => ({
    imageData: createImage(pixels, 2),
    duration: 20 + i * 30,
  }));
  for (const loopCount of [0, 1, 2, 65535]) {
    const gif = await encodeAnimated({ frames, loopCount });
    t.true(await isAnimated(gif));
    const output = await decodeAnimated(gif);
    t.is(output.loopCount, loopCount);
    t.deepEqual(
      output.frames.map(({ imageData }) => toPixels(imageData)),
      images,
    );
    t.deepEqual(
      output.frames.map(({ duration }) => duration),
      frames.map(({ duration }) => duration),
    );
    t.deepEqual(
      new Uint8Array(await encodeAnimated(output)),
      new Uint8Array(gif),
    );
  }
});

test('encodeAnimated loops forever by default', async (t) => {
  const frames = [{ imageData: createImage([RED]), duration: 100 }];
  const { loopCount } = await decodeAnimated(await encodeAnimated({ frames }));
  t.is(loopCount, 0);
});

test('spreads rounding over the frames and never goes under 20ms', async (t) => {
  const encodeDurations = async (durations: number[]) => {
    const imageData = createImage([RED]);
    const gif = await encodeAnimated({
      frames: durations.map((duration) => ({ imageData, duration })),
    });
    const { frames } = await decodeAnimated(gif);
    return frames.map(({ duration }) => duration);
  };
  const film = await encodeDurations(Array(24).fill(1000 / 24));
  t.is(
    film.reduce((sum, duration) => sum + duration, 0),
    1000,
  );
  t.deepEqual(await encodeDurations([0, 1, 10]), [20, 20, 20]);
});

test('only stores the part of a frame that changed', async (t) => {
  const size = 100;
  const pixels = Array.from({ length: size * size }, (_, i) => [
    (i * 7) % 256,
    (i * 13) % 256,
    (i * 29) % 256,
    255,
  ]);
  const imageData = createImage(pixels, size);
  const changed = createImage([BLUE, ...pixels.slice(1)], size);
  const one = await encode(imageData);
  const three = await encodeAnimated({
    frames: [imageData, changed, imageData].map((image) => ({
      imageData: image,
      duration: 100,
    })),
  });
  t.true(three.byteLength < one.byteLength + 200);
});

test('writes erased frames in a way that stricter decoders accept', async (t) => {
  // FFmpeg and stb_image fill with an opaque colour if the first frame leaves
  // out part of the image, or if an erased frame has no transparent colour
  const images = [
    [CLEAR, RED, CLEAR],
    [CLEAR, CLEAR, RED],
    [RED, CLEAR, CLEAR],
  ];
  const gif = Buffer.from(
    await encodeAnimated({
      frames: images.map((pixels) => ({
        imageData: createImage(pixels),
        duration: 100,
      })),
    }),
  );
  const controls: number[] = [];
  for (
    let at = gif.indexOf('21f904', 0, 'hex');
    at !== -1;
    at = gif.indexOf('21f904', at + 1, 'hex')
  ) {
    controls.push(at);
  }
  t.is(controls.length, 3);
  // Byte 3 holds the disposal and the transparent flag. The frame's width is at 13.
  t.is(gif.readUInt16LE(controls[0] + 13), 3);
  for (const at of controls.slice(0, 2)) {
    t.is(gif[at + 3], (BACKGROUND << 2) | 1);
  }
});

test('encodeAnimated explains what is wrong with its input', async (t) => {
  const imageData = createImage([RED]);
  const frame = { imageData, duration: 100 };
  const cases: [unknown, RegExp][] = [
    [{ frames: [] }, /at least one frame/],
    [[frame], /at least one frame/],
    [{ frames: [{ imageData }] }, /Frame 0 needs a duration/],
    [{ frames: [{ imageData, duration: -1 }] }, /Frame 0 needs a duration/],
    [{ frames: [frame], loopCount: 1.5 }, /loopCount/],
    [{ frames: [frame], loopCount: 65536 }, /loopCount/],
    [
      { frames: [frame, { ...frame, imageData: createImage([RED, RED]) }] },
      /Frame 0 is 1x1 and frame 1 is 2x1/,
    ],
  ];
  for (const [input, message] of cases) {
    await t.throwsAsync(
      () => encodeAnimated(input as Parameters<typeof encodeAnimated>[0]),
      { instanceOf: TypeError, message },
    );
  }
});

test('encode rejects images that a GIF cannot hold', async (t) => {
  const image = createImage([RED]);
  const wide = new Uint8ClampedArray(4 * 65536);
  await t.throwsAsync(() => encode({ ...image, data: wide, width: 65536 }), {
    message: /1x1 to 65535x65535/,
  });
  for (const size of [2, 65535]) {
    await t.throwsAsync(() => encode({ ...image, width: size, height: size }), {
      message: /too short for its width and height/,
    });
  }
});
