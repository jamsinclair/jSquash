export interface DecodeOptions {
  /** The largest image to decode, as width × height. `Infinity` turns the limit off. */
  maxPixels: number;
}

export const label = 'GIF';
export const mimeType = 'image/gif';
export const extension = 'gif';
// A tiny file can claim to be a huge image. This needs 50MB for each frame.
export const defaultOptions: DecodeOptions = {
  maxPixels: 12_500_000,
};
