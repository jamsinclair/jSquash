import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

import decode, { init as initDecode } from '@jsquash/jxl/decode.js';
import encode, { init as initEncode } from '@jsquash/jxl/encode.js';

const encoderPath = 'node_modules/@jsquash/jxl/codec/enc/jxl_enc_simd.wasm';
const decoderPath = 'node_modules/@jsquash/jxl/codec/dec/jxl_dec_simd.wasm';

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
      'jxl_dec_simd.wasm',
      new URL('file:///jxl_dec_simd.wasm'),
      null,
    ];
    for (const init of [initEncode, initDecode]) {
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
  for (const init of [initEncode, initDecode]) {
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

test.serial('init({ threads }) rejects bad options', async (t) => {
  const module = await importWasmModule(encoderPath);
  for (const threads of [0, -1, 1.5, NaN]) {
    await t.throwsAsync(initEncode({ threads }), { instanceOf: TypeError });
  }
  await t.throwsAsync(initEncode({ threads: 2, module }), {
    instanceOf: TypeError,
  });
  // @ts-expect-error the decoder has no threads
  await t.throwsAsync(initDecode({ threads: 2 }), { message: /one thread/ });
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
  'a failed decoder load rejects, and the next call can succeed',
  async (t) => {
    const module = await WebAssembly.compile(EMPTY_MODULE);
    await t.throwsAsync(initDecode({ module }));
    const output = await decode(await getFixturesImage('test.jxl'));
    t.is(output.width, 50);
    await initDecode({ module: await importWasmModule(decoderPath) });
  },
);
