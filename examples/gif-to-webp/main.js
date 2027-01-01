/**
 * To run this example:
 * 1. Run `pnpm install` and `pnpm run build` in the root of the repo
 * 2. Run `npx serve .` in the root of the repo
 * 3. Open /examples/gif-to-webp/ on the server it starts
 */
import { decodeAnimated } from '../../packages/gif/dist/index.js';
import { encodeAnimated } from '../../packages/webp/dist/index.js';

const form = document.querySelector('form');
const button = document.querySelector('button');
const status = document.querySelector('#status');
const output = document.querySelector('#output');
const gifImg = document.querySelector('#gif');
const webpImg = document.querySelector('#webp');
const download = document.querySelector('#download');

function formatSize(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function showImage(img, blob) {
  URL.revokeObjectURL(img.src);
  img.src = URL.createObjectURL(blob);
}

async function convert(file, quality) {
  // A still GIF has one frame, and becomes a still WebP
  const animation = await decodeAnimated(await file.arrayBuffer());
  const webpBuffer = await encodeAnimated(animation, { quality });
  return {
    webp: new Blob([webpBuffer], { type: 'image/webp' }),
    frameCount: animation.frames.length,
  };
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(form);
  const file = formData.get('file');

  button.disabled = true;
  output.hidden = true;
  status.textContent = 'Converting...';

  try {
    const { webp, frameCount } = await convert(file, Number(formData.get('quality')));
    showImage(gifImg, file);
    showImage(webpImg, webp);
    download.href = webpImg.src;
    download.download = file.name.replace(/\.gif$/i, '') + '.webp';
    status.textContent = `Frames: ${frameCount}. GIF: ${formatSize(file.size)}. WebP: ${formatSize(webp.size)}.`;
    output.hidden = false;
  } catch (error) {
    console.error(error);
    status.textContent = `Error: ${error.message}`;
  } finally {
    button.disabled = false;
  }
});
