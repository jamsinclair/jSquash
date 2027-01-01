/**
 * To run this example with Deno, run the following command:
 * deno run --allow-import --allow-net --allow-read --allow-write index.js
 *
 * Note: Requires Deno versions greater than v1.39.0, which introduced the ImageData Web API
 */
import { decode } from 'https://esm.sh/@jsquash/jpeg@2.0.0';
import { encode } from 'https://esm.sh/@jsquash/webp@2.0.0';

const jpegBuffer = await Deno.readFile('example.jpg');
const imageData = await decode(jpegBuffer);
const webpBuffer = await encode(imageData);

// Deno writeFile requires a Uint8Array as input
Deno.writeFile('example.webp', new Uint8Array(webpBuffer));
