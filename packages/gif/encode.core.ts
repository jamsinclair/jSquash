import { readAnimation, type AnimatedImageInput } from './animation.js';
import type { Codec } from './gif-codec.js';
import { checkImageData, type ImageDataLike } from './image-data.js';

const MAX_SIZE = 65535;

export function createEncode(getCodec: () => Promise<Codec>) {
  /** Encodes an animation. */
  async function encodeAnimated(
    animation: AnimatedImageInput,
  ): Promise<ArrayBuffer> {
    const { width, height, loopCount } = readAnimation(animation);
    if (!isSize(width) || !isSize(height)) {
      throw new TypeError(
        `A GIF can be from 1x1 to ${MAX_SIZE}x${MAX_SIZE}, and this image is ${width}x${height}.`,
      );
    }

    const { GifEncoder } = await getCodec();
    const encoder = new GifEncoder(width, height, loopCount);
    try {
      for (const { imageData, duration } of animation.frames) {
        const { buffer, byteOffset, byteLength } = imageData.data;
        // The pixels can be a view into a larger buffer, so keep the offset and length
        encoder.add_frame(
          new Uint8Array(buffer, byteOffset, byteLength),
          duration,
        );
      }
      return encoder.finish().buffer as ArrayBuffer;
    } finally {
      encoder.free();
    }
  }

  /** Encodes a still image. */
  async function encode(imageData: ImageDataLike): Promise<ArrayBuffer> {
    checkImageData(imageData);
    return encodeAnimated({
      frames: [{ imageData, duration: 0 }],
      // A GIF that plays once has no loop extension
      loopCount: 1,
    });
  }

  return { encode, encodeAnimated };
}

function isSize(value: number): boolean {
  return Number.isInteger(value) && value >= 1 && value <= MAX_SIZE;
}
