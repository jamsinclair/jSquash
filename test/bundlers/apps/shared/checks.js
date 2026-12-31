// Import this file first in a worker. It counts Worker constructions made
// inside the worker, which is how the harness sees the codec threads start.
import { sampleRaw } from './sample.js';

const counter = { started: 0 };
const NativeWorker = globalThis.Worker;
if (NativeWorker) {
  globalThis.Worker = class CountingWorker extends NativeWorker {
    constructor(...args) {
      counter.started += 1;
      super(...args);
    }
  };
}

const sameBytes = (a, b) => {
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  return x.length === y.length && x.every((value, i) => value === y[i]);
};

const hasText = (bytes, offset, text) =>
  [...text].every((char, i) => bytes[offset + i] === char.charCodeAt(0));

const isAvif = (bytes) => hasText(bytes, 4, 'ftyp');
const isJxl = (bytes) =>
  (bytes[0] === 0xff && bytes[1] === 0x0a) || hasText(bytes, 4, 'JXL ');
const isPng = (bytes) =>
  [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every(
    (value, i) => bytes[i] === value,
  );

// Each spec gives the encoder input, the call, and a format check
export const avifSpec = (avif) => ({
  name: 'avif',
  init: () => avif.init(),
  input: async () => {
    const { data, width, height } = sampleRaw();
    return new ImageData(data, width, height);
  },
  encode: (input) => avif.default(input),
  isFormat: isAvif,
});

export const jxlSpec = (jxl) => ({
  name: 'jxl',
  init: () => jxl.init(),
  input: async () => {
    const { data, width, height } = sampleRaw();
    return new ImageData(data, width, height);
  },
  encode: (input) => jxl.default(input),
  isFormat: isJxl,
});

export const oxipngSpec = (oxipng) => {
  let png;
  return {
    name: 'oxipng',
    init: () => oxipng.init(),
    input: async () => {
      if (!png) {
        const { data, width, height } = sampleRaw();
        const canvas = new OffscreenCanvas(width, height);
        canvas
          .getContext('2d')
          .putImageData(new ImageData(data, width, height), 0, 0);
        png = await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer();
      }
      return png.slice(0);
    },
    encode: (input) => oxipng.default(input),
    isFormat: isPng,
  };
};

async function checkCodec(spec) {
  const result = {
    encode: false,
    threads: false,
    initReuse: false,
    concurrent: false,
    threadCount: 0,
  };
  const started = counter.started;
  await spec.init();
  const first = new Uint8Array(await spec.encode(await spec.input()));
  result.threadCount = counter.started - started;
  result.threads = result.threadCount > 0;
  result.encode = first.byteLength > 0 && spec.isFormat(first);

  // Calling init() again must not start more workers
  const afterFirst = counter.started;
  await spec.init();
  await Promise.all([spec.init(), spec.init()]);
  result.initReuse = counter.started === afterFirst;

  const inRow = [];
  for (let i = 0; i < 6; i += 1) {
    inRow.push(await spec.encode(await spec.input()));
  }
  const atOnce = await Promise.all(
    Array.from({ length: 6 }, async () => spec.encode(await spec.input())),
  );
  result.concurrent = [...inRow, ...atOnce].every((bytes) =>
    sameBytes(bytes, first),
  );
  return result;
}

// Runs every spec in turn and posts one result object back to the page
export async function runChecks(specs) {
  const report = {
    isolated: self.crossOriginIsolated === true,
    hardwareConcurrency: navigator.hardwareConcurrency,
    codecs: {},
  };
  for (const spec of specs) {
    try {
      report.codecs[spec.name] = await checkCodec(spec);
    } catch (error) {
      report.codecs[spec.name] = { error: String(error?.message ?? error) };
    }
  }
  self.postMessage(report);
}
