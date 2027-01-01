// Checks the first bytes of an encoded file
const hasText = (bytes, offset, text) =>
  [...text].every((char, i) => bytes[offset + i] === char.charCodeAt(0));

export const formats = {
  avif: (bytes) => hasText(bytes, 4, 'ftyp'),
  jxl: (bytes) =>
    (bytes[0] === 0xff && bytes[1] === 0x0a) || hasText(bytes, 4, 'JXL '),
  oxipng: (bytes) =>
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
      (value, i) => bytes[i] === value,
    ),
};
