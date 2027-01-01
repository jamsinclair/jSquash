import type { AnimatedFrame, AnimatedImage } from './animation.js';
import type { Codec } from './gif-codec.js';

export function createDecode(getCodec: () => Promise<Codec>) {
  /** Decodes the first frame. */
  async function decode(data: ArrayBuffer): Promise<ImageData> {
    const { GifDecoder } = await getCodec();
    const decoder = new GifDecoder(new Uint8Array(data));
    try {
      // The decoder throws if there is no first frame
      return decoder.next_frame() as ImageData;
    } finally {
      decoder.free();
    }
  }

  /** Decodes every frame. A still image gives one frame. */
  async function decodeAnimated(data: ArrayBuffer): Promise<AnimatedImage> {
    const { GifDecoder } = await getCodec();
    const decoder = new GifDecoder(new Uint8Array(data));
    try {
      const frames: AnimatedFrame[] = [];
      let imageData = decoder.next_frame();
      while (imageData) {
        frames.push({ imageData, duration: decoder.duration });
        imageData = decoder.next_frame();
      }
      return { frames, loopCount: decoder.loop_count };
    } finally {
      decoder.free();
    }
  }

  /** Checks if there is more than one frame, without decoding any. */
  async function isAnimated(data: ArrayBuffer): Promise<boolean> {
    const codec = await getCodec();
    return codec.is_animated(new Uint8Array(data));
  }

  return { decode, decodeAnimated, isAnimated };
}
