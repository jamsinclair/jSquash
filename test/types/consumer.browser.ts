// With the DOM types, you can draw decoded images without a cast.
import avifDecode from '@jsquash/avif/decode.js';
import gifDecode, { decodeAnimated } from '@jsquash/gif/decode.js';
import heicDecode from '@jsquash/heic/decode.js';
import jpegDecode from '@jsquash/jpeg/decode.js';
import jxlDecode from '@jsquash/jxl/decode.js';
import jxrDecode from '@jsquash/jxr/decode.js';
import pngDecode from '@jsquash/png/decode.js';
import qoiDecode from '@jsquash/qoi/decode.js';
import resize from '@jsquash/resize';
import webpDecode from '@jsquash/webp/decode.js';

declare const buffer: ArrayBuffer;
declare const image: ImageData;

const { frames } = await decodeAnimated(buffer);
const images: (ImageData | null)[] = [
  await avifDecode(buffer),
  await gifDecode(buffer),
  await heicDecode(buffer),
  await jpegDecode(buffer),
  await jxlDecode(buffer),
  await jxrDecode(buffer),
  await pngDecode(buffer),
  await qoiDecode(buffer),
  await resize(image, { width: 1, height: 1 }),
  await webpDecode(buffer),
  frames[0].imageData,
];
