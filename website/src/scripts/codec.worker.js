import resize from '@jsquash/resize';

// Dynamic imports, so each worker only downloads the codec it uses
const decoders = {
  avif: async (buffer) => (await import('@jsquash/avif')).decode(buffer),
  jpeg: async (buffer) =>
    (await import('@jsquash/jpeg')).decode(buffer, { preserveOrientation: true }),
  jxl: async (buffer) => (await import('@jsquash/jxl')).decode(buffer),
  png: async (buffer) => (await import('@jsquash/png')).decode(buffer),
  webp: async (buffer) => (await import('@jsquash/webp')).decode(buffer),
};

const encoders = {
  avif: async (image) => (await import('@jsquash/avif')).encode(image),
  jpeg: async (image) => (await import('@jsquash/jpeg')).encode(image),
  jxl: async (image) => (await import('@jsquash/jxl')).encode(image),
  png: async (image) => (await import('@jsquash/oxipng')).optimise(image),
  webp: async (image) => (await import('@jsquash/webp')).encode(image),
};

const tasks = {
  async decode({ format, buffer, maxWidth = Infinity }) {
    const image = await decoders[format](buffer);
    if (image.width <= maxWidth) return image;
    const height = Math.max(1, Math.round((image.height * maxWidth) / image.width));
    return resize(image, { width: maxWidth, height });
  },
  // Encodes a tiny image so that loading the Wasm doesn't count towards the encode time
  async warmUp({ format }) {
    await encoders[format](new ImageData(16, 16));
  },
  async encode({ format, image }) {
    const start = performance.now();
    const buffer = await encoders[format](image);
    const time = performance.now() - start;
    if (format !== 'png') return { buffer, time };
    // The size before Oxipng, to show how much it saves
    const plain = await (await import('@jsquash/png')).encode(image);
    return { buffer, time, plainSize: plain.byteLength };
  },
};

addEventListener('message', async ({ data: { id, task, input } }) => {
  try {
    postMessage({ id, result: await tasks[task](input) });
  } catch (error) {
    postMessage({ id, error: String(error?.message ?? error) });
  }
});
