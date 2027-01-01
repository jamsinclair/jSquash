import initWasm, {
  GifDecoder,
  GifEncoder,
  is_animated,
} from './codec/pkg/squoosh_gif.js';
import { createRustCodec } from './rust-codec.js';

const exports = { GifDecoder, GifEncoder, is_animated };

export type Codec = typeof exports;

// encode and decode share one wasm file, so they share this too
export const codec = createRustCodec(async ({ module }) => {
  await initWasm({ module_or_path: module });
  return exports;
});
