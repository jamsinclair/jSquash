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
