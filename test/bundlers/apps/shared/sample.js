// A small gradient used as encoder input. Plain object, so Node.js routes can use it too.
export function sampleRaw(width = 64, height = 64) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (i * 7 + (i >> 3) * 13) % 251;
  }
  return { data, width, height, colorSpace: 'srgb' };
}
