import type { AnimatedFrame, AnimatedImage } from './animation.js';
import type { DecodedImage } from './decoded-image.js';
import type { Codec } from './gif-codec.js';
import { defaultOptions, type DecodeOptions } from './meta.js';

export function createDecode(getCodec: () => Promise<Codec>) {
  /** Decodes the first frame. */
  async function decode(
    data: ArrayBuffer,
    options?: Partial<DecodeOptions>,
  ): Promise<DecodedImage> {
    const maxPixels = readMaxPixels(options);
    const { GifDecoder } = await getCodec();
    const decoder = new GifDecoder(new Uint8Array(data), maxPixels);
    try {
      // The decoder throws if there is no first frame
      return decoder.next_frame() as DecodedImage;
    } finally {
      decoder.free();
    }
  }

  /** Decodes every frame. A still image gives one frame. */
  async function decodeAnimated(
    data: ArrayBuffer,
    options?: Partial<DecodeOptions>,
  ): Promise<AnimatedImage> {
    const maxPixels = readMaxPixels(options);
    const { GifDecoder } = await getCodec();
    const decoder = new GifDecoder(new Uint8Array(data), maxPixels);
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

function readMaxPixels({
  maxPixels = defaultOptions.maxPixels,
}: Partial<DecodeOptions> = {}): number {
  if (typeof maxPixels !== 'number' || !(maxPixels > 0)) {
    throw new TypeError(
      'maxPixels must be a number above 0. Use Infinity for no limit.',
    );
  }
  return maxPixels;
}
