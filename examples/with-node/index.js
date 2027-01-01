/**
 * To run this example:
 * 1. Run `pnpm install` and `pnpm run build` in the root of the repo
 * 2. Run `npm install` in this folder
 * 3. Run `node index.js`
 */
import { readFile, writeFile } from 'node:fs/promises';
import decodeJpeg from '@jsquash/jpeg/decode';
import optimiseJpeg from '@jsquash/jpeg/optimise';
import encodePng from '@jsquash/png/encode';

const jpeg = await readFile('example.jpg');

// Decode the Jpeg image to ImageData format
const imageData = await decodeJpeg(jpeg);

// Encode the ImageData to Png file
const pngBuffer = await encodePng(imageData);
await writeFile('example.png', new Uint8Array(pngBuffer));

// Losslessly shrink the Jpeg without re-encoding its pixels
const optimisedJpeg = await optimiseJpeg(jpeg);
await writeFile('example.optimised.jpg', new Uint8Array(optimisedJpeg));
