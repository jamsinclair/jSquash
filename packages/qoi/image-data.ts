// Copied from shared/image-data.ts. Edit that file, then run `pnpm run sync`.
/** RGBA pixels. A real `ImageData` works, and so does a plain object. */
export interface ImageDataLike {
  readonly data: Uint8ClampedArray | Uint8Array;
  readonly width: number;
  readonly height: number;
  /** Not used. It lets you pass an object that has every `ImageData` property. */
  readonly colorSpace?: string;
}

/** Some codecs read past the end of short data, which can expose earlier images. */
export function checkImageData(image: {
  data: { length: number };
  width: number;
  height: number;
}): void {
  if (image.data.length < image.width * image.height * 4) {
    throw new TypeError(
      'The image data is too short for its width and height.',
    );
  }
}
