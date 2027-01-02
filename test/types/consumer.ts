// Type-checks calls to the built packages. The tests compile this file and never run it.
import avifDecode, { init as avifDecodeInit } from '@jsquash/avif/decode.js';
import avifEncode, { init as avifEncodeInit } from '@jsquash/avif/encode.js';
import gifDecode, {
  decodeAnimated as gifDecodeAnimated,
  init as gifDecodeInit,
} from '@jsquash/gif/decode.js';
import gifEncode, {
  encodeAnimated as gifEncodeAnimated,
  init as gifEncodeInit,
} from '@jsquash/gif/encode.js';
import heicDecode, { init as heicDecodeInit } from '@jsquash/heic/decode.js';
import jpegDecode, { init as jpegDecodeInit } from '@jsquash/jpeg/decode.js';
import jpegEncode, { init as jpegEncodeInit } from '@jsquash/jpeg/encode.js';
import { init as jpegOptimiseInit } from '@jsquash/jpeg/optimise.js';
import jxlDecode, { init as jxlDecodeInit } from '@jsquash/jxl/decode.js';
import jxlEncode, { init as jxlEncodeInit } from '@jsquash/jxl/encode.js';
import jxrDecode, { init as jxrDecodeInit } from '@jsquash/jxr/decode.js';
import optimise, { init as oxipngInit } from '@jsquash/oxipng/optimise.js';
import pngDecode, { init as pngDecodeInit } from '@jsquash/png/decode.js';
import pngEncode, { init as pngEncodeInit } from '@jsquash/png/encode.js';
import resize, { initHqx, initMagicKernel, initResize } from '@jsquash/resize';
import qoiDecode, { init as qoiDecodeInit } from '@jsquash/qoi/decode.js';
import qoiEncode, { init as qoiEncodeInit } from '@jsquash/qoi/encode.js';
import webpDecode, {
  decodeAnimated as webpDecodeAnimated,
  init as webpDecodeInit,
} from '@jsquash/webp/decode.js';
import webpEncode, { init as webpEncodeInit } from '@jsquash/webp/encode.js';
import {
  encodeAnimated as webpEncodeAnimated,
  init as webpEncodeAnimatedInit,
} from '@jsquash/webp/encode-animated.js';

declare const MODULE: WebAssembly.Module;
declare const moduleOrUndefined: WebAssembly.Module | undefined;
declare const buffer: ArrayBuffer;

const options = { locateFile: (path: string) => path };

avifDecodeInit();
avifDecodeInit({});
avifDecodeInit({ module: MODULE });
avifDecodeInit({ module: moduleOrUndefined });
avifDecodeInit(options);
avifDecodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
avifDecodeInit(null);
// @ts-expect-error the module goes inside the options
avifDecodeInit(MODULE, {});
// @ts-expect-error removed option
avifDecodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
avifDecodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
avifDecodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
avifDecodeInit('codec.wasm');

avifEncodeInit();
avifEncodeInit({});
avifEncodeInit({ module: MODULE });
avifEncodeInit({ module: moduleOrUndefined });
avifEncodeInit(options);
avifEncodeInit({ module: MODULE, ...options });
avifEncodeInit({ threads: 4 });
// @ts-expect-error threads must be a number
avifEncodeInit({ threads: '4' });
// @ts-expect-error null is not an options object
avifEncodeInit(null);
// @ts-expect-error the module goes inside the options
avifEncodeInit(MODULE, {});
// @ts-expect-error removed option
avifEncodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
avifEncodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
avifEncodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
avifEncodeInit('codec.wasm');

heicDecodeInit();
heicDecodeInit({});
heicDecodeInit({ module: MODULE });
heicDecodeInit({ module: moduleOrUndefined });
heicDecodeInit(options);
heicDecodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
heicDecodeInit(null);
// @ts-expect-error the module goes inside the options
heicDecodeInit(MODULE, {});
// @ts-expect-error removed option
heicDecodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
heicDecodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
heicDecodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
heicDecodeInit('codec.wasm');
// @ts-expect-error heic has no threads
heicDecodeInit({ threads: 4 });

jpegDecodeInit();
jpegDecodeInit({});
jpegDecodeInit({ module: MODULE });
jpegDecodeInit({ module: moduleOrUndefined });
jpegDecodeInit(options);
jpegDecodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
jpegDecodeInit(null);
// @ts-expect-error the module goes inside the options
jpegDecodeInit(MODULE, {});
// @ts-expect-error removed option
jpegDecodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
jpegDecodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
jpegDecodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
jpegDecodeInit('codec.wasm');
// @ts-expect-error jpeg has no threads
jpegDecodeInit({ threads: 4 });

jpegEncodeInit();
jpegEncodeInit({});
jpegEncodeInit({ module: MODULE });
jpegEncodeInit({ module: moduleOrUndefined });
jpegEncodeInit(options);
jpegEncodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
jpegEncodeInit(null);
// @ts-expect-error the module goes inside the options
jpegEncodeInit(MODULE, {});
// @ts-expect-error removed option
jpegEncodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
jpegEncodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
jpegEncodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
jpegEncodeInit('codec.wasm');
// @ts-expect-error jpeg has no threads
jpegEncodeInit({ threads: 4 });

jpegOptimiseInit();
jpegOptimiseInit({});
jpegOptimiseInit({ module: MODULE });
jpegOptimiseInit({ module: moduleOrUndefined });
jpegOptimiseInit(options);
jpegOptimiseInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
jpegOptimiseInit(null);
// @ts-expect-error the module goes inside the options
jpegOptimiseInit(MODULE, {});
// @ts-expect-error removed option
jpegOptimiseInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
jpegOptimiseInit({ locateFile: 123 });
// @ts-expect-error misspelt option
jpegOptimiseInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
jpegOptimiseInit('codec.wasm');
// @ts-expect-error jpeg has no threads
jpegOptimiseInit({ threads: 4 });

jxlDecodeInit();
jxlDecodeInit({});
jxlDecodeInit({ module: MODULE });
jxlDecodeInit({ module: moduleOrUndefined });
jxlDecodeInit(options);
jxlDecodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
jxlDecodeInit(null);
// @ts-expect-error the module goes inside the options
jxlDecodeInit(MODULE, {});
// @ts-expect-error removed option
jxlDecodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
jxlDecodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
jxlDecodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
jxlDecodeInit('codec.wasm');
// @ts-expect-error the decoder has no threads
jxlDecodeInit({ threads: 4 });

jxlEncodeInit();
jxlEncodeInit({});
jxlEncodeInit({ module: MODULE });
jxlEncodeInit({ module: moduleOrUndefined });
jxlEncodeInit(options);
jxlEncodeInit({ module: MODULE, ...options });
jxlEncodeInit({ threads: 4 });
// @ts-expect-error threads must be a number
jxlEncodeInit({ threads: '4' });
// @ts-expect-error null is not an options object
jxlEncodeInit(null);
// @ts-expect-error the module goes inside the options
jxlEncodeInit(MODULE, {});
// @ts-expect-error removed option
jxlEncodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
jxlEncodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
jxlEncodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
jxlEncodeInit('codec.wasm');

qoiDecodeInit();
qoiDecodeInit({});
qoiDecodeInit({ module: MODULE });
qoiDecodeInit({ module: moduleOrUndefined });
qoiDecodeInit(options);
qoiDecodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
qoiDecodeInit(null);
// @ts-expect-error the module goes inside the options
qoiDecodeInit(MODULE, {});
// @ts-expect-error removed option
qoiDecodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
qoiDecodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
qoiDecodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
qoiDecodeInit('codec.wasm');
// @ts-expect-error qoi has no threads
qoiDecodeInit({ threads: 4 });

qoiEncodeInit();
qoiEncodeInit({});
qoiEncodeInit({ module: MODULE });
qoiEncodeInit({ module: moduleOrUndefined });
qoiEncodeInit(options);
qoiEncodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
qoiEncodeInit(null);
// @ts-expect-error the module goes inside the options
qoiEncodeInit(MODULE, {});
// @ts-expect-error removed option
qoiEncodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
qoiEncodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
qoiEncodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
qoiEncodeInit('codec.wasm');
// @ts-expect-error qoi has no threads
qoiEncodeInit({ threads: 4 });

webpDecodeInit();
webpDecodeInit({});
webpDecodeInit({ module: MODULE });
webpDecodeInit({ module: moduleOrUndefined });
webpDecodeInit(options);
webpDecodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
webpDecodeInit(null);
// @ts-expect-error the module goes inside the options
webpDecodeInit(MODULE, {});
// @ts-expect-error removed option
webpDecodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
webpDecodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
webpDecodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
webpDecodeInit('codec.wasm');
// @ts-expect-error webp has no threads
webpDecodeInit({ threads: 4 });

webpEncodeInit();
webpEncodeInit({});
webpEncodeInit({ module: MODULE });
webpEncodeInit({ module: moduleOrUndefined });
webpEncodeInit(options);
webpEncodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
webpEncodeInit(null);
// @ts-expect-error the module goes inside the options
webpEncodeInit(MODULE, {});
// @ts-expect-error removed option
webpEncodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
webpEncodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
webpEncodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
webpEncodeInit('codec.wasm');
// @ts-expect-error webp has no threads
webpEncodeInit({ threads: 4 });

webpEncodeAnimatedInit();
webpEncodeAnimatedInit({});
webpEncodeAnimatedInit({ module: MODULE });
webpEncodeAnimatedInit({ module: moduleOrUndefined });
webpEncodeAnimatedInit(options);
webpEncodeAnimatedInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
webpEncodeAnimatedInit(null);
// @ts-expect-error the module goes inside the options
webpEncodeAnimatedInit(MODULE, {});
// @ts-expect-error removed option
webpEncodeAnimatedInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
webpEncodeAnimatedInit({ locateFile: 123 });
// @ts-expect-error misspelt option
webpEncodeAnimatedInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
webpEncodeAnimatedInit('codec.wasm');
// @ts-expect-error webp has no threads
webpEncodeAnimatedInit({ threads: 4 });

jxrDecodeInit();
jxrDecodeInit({});
jxrDecodeInit({ module: MODULE });
jxrDecodeInit({ module: moduleOrUndefined });
jxrDecodeInit(options);
jxrDecodeInit({ module: MODULE, ...options });
// @ts-expect-error null is not an options object
jxrDecodeInit(null);
// @ts-expect-error the module goes inside the options
jxrDecodeInit(MODULE, {});
// @ts-expect-error removed option
jxrDecodeInit({ wasmBinary: new Uint8Array() });
// @ts-expect-error locateFile must be a function
jxrDecodeInit({ locateFile: 123 });
// @ts-expect-error misspelt option
jxrDecodeInit({ locatefile: options.locateFile });
// @ts-expect-error a path is not an options object
jxrDecodeInit('codec.wasm');
// @ts-expect-error jxr has no threads
jxrDecodeInit({ threads: 4 });

oxipngInit();
oxipngInit({ module: MODULE });
oxipngInit({ module: buffer });
oxipngInit({ threads: 4 });
// @ts-expect-error threads must be a number
oxipngInit({ threads: '4' });
// @ts-expect-error misspelt option
oxipngInit({ modul: MODULE });

pngDecodeInit();
pngDecodeInit({ module: MODULE });
pngDecodeInit({ module: buffer });
// @ts-expect-error threads is not supported, as png has no threads
pngDecodeInit({ threads: 4 });
// @ts-expect-error misspelt option
pngDecodeInit({ modul: MODULE });
pngEncodeInit();
pngEncodeInit({ module: MODULE });
pngEncodeInit({ module: buffer });
// @ts-expect-error threads is not supported, as png has no threads
pngEncodeInit({ threads: 4 });
// @ts-expect-error misspelt option
pngEncodeInit({ modul: MODULE });

gifDecodeInit();
gifDecodeInit({ module: MODULE });
gifDecodeInit({ module: buffer });
// @ts-expect-error threads is not supported, as gif has no threads
gifDecodeInit({ threads: 4 });
// @ts-expect-error misspelt option
gifDecodeInit({ modul: MODULE });
gifEncodeInit();
gifEncodeInit({ module: MODULE });
gifEncodeInit({ module: buffer });
// @ts-expect-error threads is not supported, as gif has no threads
gifEncodeInit({ threads: 4 });
// @ts-expect-error misspelt option
gifEncodeInit({ modul: MODULE });

const animation = await gifDecodeAnimated(buffer);
const gif: ArrayBuffer = await gifEncodeAnimated(animation);
gifEncodeAnimated({ frames: animation.frames });
gifDecodeAnimated(buffer, { maxPixels: Infinity });
// @ts-expect-error misspelt option
gifDecodeAnimated(buffer, { maxPixel: 1 });
// @ts-expect-error the frames go inside an object
gifEncodeAnimated(animation.frames);
// @ts-expect-error every frame needs a duration
gifEncodeAnimated({ frames: [{ imageData: animation.frames[0].imageData }] });

const webpAnimation = await webpDecodeAnimated(buffer, { maxPixels: 1 });
const webp: ArrayBuffer = await webpEncodeAnimated(animation, { lossless: 1 });
gifEncodeAnimated(webpAnimation);
webpEncodeAnimated({ frames: webpAnimation.frames });
// @ts-expect-error misspelt option
webpEncodeAnimated(animation, { qualty: 1 });
// @ts-expect-error the frames go inside an object
webpEncodeAnimated(animation.frames);

const png16 = await pngDecode(buffer, { bitDepth: 16 });
const png16Pixels: Uint16Array | undefined = png16?.data;
const png8Pixels: Uint8ClampedArray | undefined = (await pngDecode(buffer))
  ?.data;

for (const init of [initResize, initHqx, initMagicKernel]) {
  init();
  init({ module: MODULE });
  init({ module: buffer });
  // @ts-expect-error resize has no threads
  init({ threads: 4 });
  // @ts-expect-error misspelt option
  init({ modul: MODULE });
}

type IsAny<T> = 0 extends 1 & T ? true : false;

const jxrFloat = await jxrDecode(buffer, { bitDepth: 32 });
const jxrFloatPixels: Float32Array = jxrFloat.data;
const jxr8Pixels: Uint8ClampedArray = (await jxrDecode(buffer)).data;
// @ts-expect-error jxr decodes to 8 or 32 bits
jxrDecode(buffer, { bitDepth: 16 });

const image = await avifDecode(buffer, { bitDepth: 16 });
const imageIsAny: IsAny<typeof image> = false;
const pixels: Uint16Array | undefined = image?.data;

// Decoded images have a type with or without the DOM types
const decoded = [
  await avifDecode(buffer),
  await gifDecode(buffer),
  await heicDecode(buffer),
  await jpegDecode(buffer),
  await jxlDecode(buffer),
  await jxrDecode(buffer),
  await pngDecode(buffer),
  await qoiDecode(buffer),
  await resize(
    { data: new Uint8Array(4), width: 1, height: 1 },
    { width: 1, height: 1 },
  ),
  await webpDecode(buffer),
  animation.frames[0].imageData,
  webpAnimation.frames[0].imageData,
];
for (const result of decoded) {
  if (!result) continue;
  const resultPixels: Uint8ClampedArray = result.data;
  qoiEncode(result);
  // @ts-expect-error fails if one of the results is any
  const notAny: number = result;
}

// Inputs can be plain objects, with or without the DOM types
const resizeTo = (data: Parameters<typeof resize>[0]) =>
  resize(data, { width: 1, height: 1 });
const size = { width: 1, height: 1 };
const clamped = { ...size, data: new Uint8ClampedArray(4) };
const bytes = { ...size, data: new Uint8Array(4) };
const uint16 = { ...size, data: new Uint16Array(4) };

for (const encode of [
  avifEncode,
  gifEncode,
  jpegEncode,
  jxlEncode,
  optimise,
  pngEncode,
  qoiEncode,
  resizeTo,
  webpEncode,
]) {
  encode(clamped);
  encode(bytes);
  encode({ ...size, data: new Uint8ClampedArray(4), colorSpace: 'srgb' });
  // @ts-expect-error not an image
  encode(12345);
  // @ts-expect-error the height is missing
  encode({ width: 1, data: new Uint8Array(4) });
  // @ts-expect-error 16-bit pixels need the bitDepth option
  encode(uint16);
}
// Object literals written for ImageData have a colorSpace
webpEncode({
  data: new Uint8ClampedArray(4),
  width: 1,
  height: 1,
  colorSpace: 'srgb',
});
avifEncode(uint16, { bitDepth: 10 });
pngEncode(uint16, { bitDepth: 16 });
gifEncodeAnimated({ frames: [{ imageData: bytes, duration: 1 }] });
webpEncodeAnimated({ frames: [{ imageData: bytes, duration: 1 }] });
