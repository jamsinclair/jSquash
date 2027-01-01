import initWasm, {
  decode,
  decode_rgba16,
  encode,
} from './codec/pkg/squoosh_png.js';
import { readWasm } from './read-wasm.node.js';
import { createRustCodec } from './rust-codec.js';

export const codec = createRustCodec(async ({ module }) => {
  await initWasm({
    module_or_path:
      module ??
      (await readWasm(
        '@jsquash/png',
        'squoosh_png_bg.wasm',
        () => new URL('./codec/pkg/squoosh_png_bg.wasm', import.meta.url),
      )),
  });
  return { decode, decode_rgba16, encode };
});
