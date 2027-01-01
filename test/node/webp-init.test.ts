import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init as initDecode } from '@jsquash/webp/decode.js';
import encode, { init as initEncode } from '@jsquash/webp/encode.js';
import encodeAnimated, {
  init as initEncodeAnimated,
} from '@jsquash/webp/encode-animated.js';

const encoderPath = 'node_modules/@jsquash/webp/codec/enc/webp_enc_simd.wasm';
const animatedEncoderPath =
  'node_modules/@jsquash/webp/codec/enc/webp_enc_animated_simd.wasm';
const decoderPath = 'node_modules/@jsquash/webp/codec/dec/webp_dec.wasm';

// The smallest valid module. It has no exports, so the codec can't start with it.
const EMPTY_MODULE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0]);

// Serial, and first in this file, so no codec has loaded yet

test.serial(
  'every old init form throws a TypeError that names init({ module })',
  async (t) => {
    const bytes = new Uint8Array(8);
    const forms: unknown[] = [
      await importWasmModule(decoderPath),
      bytes.buffer,
      bytes,
      'webp_dec.wasm',
      new URL('file:///webp_dec.wasm'),
      null,
    ];
    for (const init of [initEncode, initEncodeAnimated, initDecode]) {
      for (const form of forms) {
        const error = await t.throwsAsync(
          () => init(form as Parameters<typeof init>[0]),
          { instanceOf: TypeError },
        );
        t.regex(error?.message ?? '', /init\(\{ module, \.\.\.options \}\)/);
      }
    }
  },
);

test.serial('removed options throw a TypeError that names them', async (t) => {
  for (const init of [initEncode, initEncodeAnimated, initDecode]) {
    for (const name of [
      'wasmBinary',
      'instantiateWasm',
      'mainScriptUrlOrBlob',
    ]) {
      const options = { [name]: undefined } as Parameters<typeof init>[0];
      const error = await t.throwsAsync(() => init(options), {
        instanceOf: TypeError,
      });
      t.true(error?.message.includes(name));
    }
  }
});

test.serial('init({ threads }) throws, as webp has no threads', async (t) => {
  for (const init of [initEncode, initEncodeAnimated, initDecode]) {
    const options = { threads: 4 } as Parameters<typeof init>[0];
    const error = await t.throwsAsync(() => init(options), {
      instanceOf: TypeError,
    });
    t.regex(error?.message ?? '', /threads/);
  }
});

test.serial(
  'a failed encoder load rejects, and the next call can succeed',
  async (t) => {
    const module = await WebAssembly.compile(EMPTY_MODULE);
    await t.throwsAsync(initEncode({ module }));
    const output = await encode({
      data: new Uint8ClampedArray(4 * 8 * 8),
      width: 8,
      height: 8,
      colorSpace: 'srgb',
    });
    t.true(output instanceof ArrayBuffer);
    await initEncode({ module: await importWasmModule(encoderPath) });
  },
);

test.serial(
  'a failed animation encoder load rejects, and the next call can succeed',
  async (t) => {
    const module = await WebAssembly.compile(EMPTY_MODULE);
    await t.throwsAsync(initEncodeAnimated({ module }));
    const imageData = {
      data: new Uint8ClampedArray(4 * 8 * 8),
      width: 8,
      height: 8,
      colorSpace: 'srgb' as const,
    };
    const output = await encodeAnimated({
      frames: [{ imageData, duration: 100 }],
    });
    t.true(output instanceof ArrayBuffer);
    await initEncodeAnimated({
      module: await importWasmModule(animatedEncoderPath),
    });
  },
);

test.serial(
  'a failed decoder load rejects, and the next call can succeed',
  async (t) => {
    const module = await WebAssembly.compile(EMPTY_MODULE);
    await t.throwsAsync(initDecode({ module }));
    const output = await decode(await getFixturesImage('test.webp'));
    t.is(output.width, 50);
    await initDecode({ module: await importWasmModule(decoderPath) });
  },
);
