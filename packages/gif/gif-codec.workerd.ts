import initWasm, {
  GifDecoder,
  GifEncoder,
  is_animated,
} from './codec/pkg/squoosh_gif.js';
import wasmModule from './codec/pkg/squoosh_gif_bg.wasm';
import { createRustCodec } from './rust-codec.js';

export const codec = createRustCodec(async ({ module }) => {
  await initWasm({ module_or_path: module ?? wasmModule });
  return { GifDecoder, GifEncoder, is_animated };
});
