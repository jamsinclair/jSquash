// Copied from shared/animation.ts. Edit that file, then run `pnpm run sync`.
import type { DecodedImage } from './decoded-image.js';
import type { ImageDataLike } from './image-data.js';

export interface AnimatedFrame {
  /** The whole picture at this point, not only the part that changed. */
  imageData: DecodedImage;
  /** How long to show the frame, in milliseconds. */
  duration: number;
}

export interface AnimatedImage {
  frames: AnimatedFrame[];
  /** How many times to play the animation. 0 means forever. */
  loopCount: number;
}

export interface AnimatedFrameInput {
  /** The whole picture at this point, not only the part that changed. */
  imageData: ImageDataLike;
  /** How long to show the frame, in milliseconds. */
  duration: number;
}

/** What `encodeAnimated` takes. You can pass the result of any `decodeAnimated`. */
export interface AnimatedImageInput {
  frames: readonly AnimatedFrameInput[];
  /** How many times to play the animation. Defaults to 0, which means forever. */
  loopCount?: number;
}

const MAX_LOOP_COUNT = 65535;

/** Checks the input, and returns the size that every frame has. */
export function readAnimation({ frames, loopCount = 0 }: AnimatedImageInput): {
  width: number;
  height: number;
  loopCount: number;
} {
  if (!Array.isArray(frames) || frames.length === 0) {
    throw new TypeError(
      'encodeAnimated() needs at least one frame: encodeAnimated({ frames: [{ imageData, duration }] }).',
    );
  }
  if (
    !Number.isInteger(loopCount) ||
    loopCount < 0 ||
    loopCount > MAX_LOOP_COUNT
  ) {
    throw new TypeError(
      `loopCount must be a whole number from 0 to ${MAX_LOOP_COUNT}.`,
    );
  }
  const { width, height } = frames[0].imageData;
  frames.forEach(({ imageData, duration }, index) => {
    if (imageData.width !== width || imageData.height !== height) {
      throw new TypeError(
        `All frames must be the same size. Frame 0 is ${width}x${height} and frame ${index} is ${imageData.width}x${imageData.height}.`,
      );
    }
    if (imageData.data.byteLength !== width * height * 4) {
      throw new TypeError(
        `The pixels of frame ${index} do not match its width and height.`,
      );
    }
    if (!Number.isFinite(duration) || duration < 0) {
      throw new TypeError(
        `Frame ${index} needs a duration in milliseconds, and has ${duration}.`,
      );
    }
  });
  return { width, height, loopCount };
}
