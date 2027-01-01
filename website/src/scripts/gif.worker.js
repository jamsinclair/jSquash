import { decodeAnimated } from '@jsquash/gif';
import { encodeAnimated } from '@jsquash/webp';

const options = { lossy: { quality: 75 }, lossless: { lossless: 1 } };

addEventListener('message', async ({ data: file }) => {
  try {
    const animation = await decodeAnimated(await file.arrayBuffer());
    const { width, height } = animation.frames[0].imageData;
    postMessage({ type: 'decoded', width, height, frames: animation.frames.length });

    // Encodes a tiny image so that loading the Wasm doesn't count towards the encode time
    await encodeAnimated({ frames: [{ imageData: new ImageData(16, 16), duration: 100 }] });

    for (const [id, option] of Object.entries(options)) {
      postMessage({ type: 'encoding', id });
      const start = performance.now();
      const buffer = await encodeAnimated(animation, option);
      postMessage({ type: 'encoded', id, buffer, time: performance.now() - start });
    }
    postMessage({ type: 'done' });
  } catch {
    postMessage({ type: 'failed' });
  }
});
