import initWasm, {
  GifDecoder,
  GifEncoder,
  is_animated,
} from './codec/pkg/squoosh_gif.js';
import { readWasm } from './read-wasm.node.js';
import { createRustCodec } from './rust-codec.js';

export const codec = createRustCodec(async ({ module }) => {
  await initWasm({
    module_or_path:
      module ??
      (await readWasm(
        '@jsquash/gif',
        'squoosh_gif_bg.wasm',
        () => new URL('./codec/pkg/squoosh_gif_bg.wasm', import.meta.url),
      )),
  });
  return { GifDecoder, GifEncoder, is_animated };
});
