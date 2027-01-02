// Copied from shared/decoded-image.ts. Edit that file, then run `pnpm run sync`.
type EnvironmentImage = typeof globalThis extends {
  ImageData: { prototype: infer T };
}
  ? T
  : { data: Uint8ClampedArray; width: number; height: number };

/**
 * RGBA pixels. This is an `ImageData` if your TypeScript project includes the DOM
 * types, and a plain object if it doesn't.
 */
// An interface keeps its name in the published types. TypeScript would replace a
// type alias with our own `ImageData`.
export interface DecodedImage extends EnvironmentImage {}
