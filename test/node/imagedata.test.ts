import test from 'ava';
import { importWasmModule, getFixturesImage } from './utils.js';

// Some edge runtimes have no ImageData, and aren't Node.js or Cloudflare
// Workers. They load the same files as browsers.
Object.defineProperty(process, 'release', { value: { name: 'edge' } });
const scope = globalThis as any;

const load = (file: string) => {
  delete scope.ImageData;
  return import(
    new URL(`../../node_modules/@jsquash/${file}`, import.meta.url).href
  );
};
const wasm = (file: string) =>
  importWasmModule(`node_modules/@jsquash/${file}`);

const decoders = {
  avif: ['test.avif', 'dec/avif_dec.wasm'],
  gif: ['test.gif', 'pkg/squoosh_gif_bg.wasm'],
  heic: ['test.heic', 'dec/heic_dec.wasm'],
  jpeg: ['test.jpeg', 'dec/mozjpeg_dec.wasm'],
  jxl: ['test.jxl', 'dec/jxl_dec_simd.wasm'],
  jxr: ['test.jxr', 'dec/jxr_dec.wasm'],
  png: ['test.png', 'pkg/squoosh_png_bg.wasm'],
  qoi: ['test.qoi', 'dec/qoi_dec.wasm'],
  webp: ['test.webp', 'dec/webp_dec.wasm'],
};

for (const [name, [image, file]] of Object.entries(decoders)) {
  test.serial(`${name} decodes without a built-in ImageData`, async (t) => {
    const { default: decode, init } = await load(`${name}/decode.js`);
    await init({ module: await wasm(`${name}/codec/${file}`) });
    const result = await decode(await getFixturesImage(image));
    t.true(result instanceof scope.ImageData);
    t.is(result.width, 50);
  });
}

test.serial('resize works without a built-in ImageData', async (t) => {
  const { default: resize, initResize } = await load('resize/index.js');
  await initResize({
    module: await wasm('resize/lib/resize/pkg/squoosh_resize_bg.wasm'),
  });
  const image = { data: new Uint8ClampedArray(4 * 64), width: 8, height: 8 };
  const result = await resize(image, { width: 4, height: 4 });
  t.true(result instanceof scope.ImageData);
});

test.serial('oxipng works without a built-in ImageData', async (t) => {
  const { default: optimise, init } = await load('oxipng/optimise.js');
  await init({ module: await wasm('oxipng/codec/pkg/squoosh_oxipng_bg.wasm') });
  const output = await optimise(await getFixturesImage('test.png'));
  t.true(output.byteLength > 0);
});
