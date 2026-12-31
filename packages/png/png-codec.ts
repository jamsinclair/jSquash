import initWasm, {
  decode,
  decode_rgba16,
  encode,
} from './codec/pkg/squoosh_png.js';
import { createRustCodec } from './rust-codec.js';

// encode and decode share one wasm file, so they share this too
export const codec = createRustCodec(async ({ module }) => {
  await initWasm({ module_or_path: module });
  return { decode, decode_rgba16, encode };
});
