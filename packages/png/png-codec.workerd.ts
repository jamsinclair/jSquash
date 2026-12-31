import initWasm, {
  decode,
  decode_rgba16,
  encode,
} from './codec/pkg/squoosh_png.js';
import wasmModule from './codec/pkg/squoosh_png_bg.wasm';
import { createRustCodec } from './rust-codec.js';

export const codec = createRustCodec(async ({ module }) => {
  await initWasm({ module_or_path: module ?? wasmModule });
  return { decode, decode_rgba16, encode };
});
