import test from 'ava';

import encodeAvif from '@jsquash/avif/encode.js';
import encodeGif, {
  encodeAnimated as encodeAnimatedGif,
} from '@jsquash/gif/encode.js';
import encodeJpeg from '@jsquash/jpeg/encode.js';
import encodeJxl from '@jsquash/jxl/encode.js';
import optimise from '@jsquash/oxipng/optimise.js';
import encodePng from '@jsquash/png/encode.js';
import encodeQoi from '@jsquash/qoi/encode.js';
import resize from '@jsquash/resize';
import encodeWebp from '@jsquash/webp/encode.js';
import { encodeAnimated as encodeAnimatedWebp } from '@jsquash/webp/encode-animated.js';

const size = { width: 16, height: 16 };
const pixels = Uint8ClampedArray.from({ length: 4 * 16 * 16 }, (_, i) =>
  i % 4 === 3 ? 255 : (i * 7) % 256,
);
// An odd offset, because Node.js can put a Buffer anywhere in a larger one
const buffer = Buffer.alloc(pixels.length + 18);
buffer.set(pixels, 13);
const plain = { ...size, data: buffer.subarray(13, 13 + pixels.length) };

type Image = { data: Uint8ClampedArray | Uint8Array } & typeof size;
const frames = (imageData: Image) => ({
  frames: [{ imageData, duration: 50 }],
});
const double = { width: 32, height: 32 };

const functions: Record<string, (image: Image) => Promise<unknown>> = {
  'avif encode': (image) => encodeAvif(image),
  'gif encode': (image) => encodeGif(image),
  'gif encodeAnimated': (image) => encodeAnimatedGif(frames(image)),
  'jpeg encode': (image) => encodeJpeg(image),
  'jxl encode': (image) => encodeJxl(image),
  'oxipng optimise': (image) => optimise(image),
  'png encode': (image) => encodePng(image),
  'qoi encode': (image) => encodeQoi(image),
  'webp encode': (image) => encodeWebp(image),
  'webp encodeAnimated': (image) => encodeAnimatedWebp(frames(image)),
  resize: (image) => resize(image, double),
  'resize contain': (image) =>
    resize(image, { width: 8, height: 12, fitMethod: 'contain' }),
  'resize hqx': (image) => resize(image, { ...double, method: 'hqx' }),
  'resize magicKernel': (image) =>
    resize(image, { ...double, method: 'magicKernel' }),
};

for (const [name, run] of Object.entries(functions)) {
  test.serial(`${name} takes a plain object with a Buffer`, async (t) => {
    const expected = await run(new ImageData(pixels, 16, 16));
    t.deepEqual(await run(plain), expected);
  });
}
