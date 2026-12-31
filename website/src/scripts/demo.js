const root = document.querySelector('#demo');
const $ = (selector) => root.querySelector(selector);

const fileInput = $('input[type=file]');
const widthSelect = $('select');
const runButton = $('[data-run]');
const figure = $('figure');
const canvas = $('canvas');
const message = $('[data-message]');
const plainSizeLabel = $('[data-plain-size]');
const rows = new Map([...root.querySelectorAll('[data-format]')].map((row) => [row.dataset.format, row]));
const formats = [...rows.keys()].filter((format) => format !== 'original');

const workers = new Map();
let source; // The File or Blob to convert. Unset until the visitor starts the demo
let results = new Map();
let currentRun = 0;
let nextId = 0;

function dropWorker(name) {
  workers.get(name)?.worker.terminate();
  workers.delete(name);
}

/** Runs a task on the named worker, starting the worker on first use. */
function call(name, task, input) {
  if (!workers.has(name)) {
    const worker = new Worker(new URL('./codec.worker.js', import.meta.url), { type: 'module' });
    const pending = new Map();
    workers.set(name, { worker, pending });
    worker.onmessage = ({ data: { id, result, error } }) => {
      const { resolve, reject } = pending.get(id);
      pending.delete(id);
      if (error === undefined) return resolve(result);
      dropWorker(name); // A failed Wasm instance may not be safe to use again
      reject(new Error(error));
    };
    worker.onerror = () => {
      dropWorker(name);
      pending.forEach(({ reject }) => reject(new Error('The worker failed to load')));
    };
  }
  const { worker, pending } = workers.get(name);
  return new Promise((resolve, reject) => {
    const id = nextId++;
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, task, input });
  });
}

function formatOf(file) {
  const type = file.type.startsWith('image/')
    ? file.type.slice('image/'.length)
    : (file.name ?? '').split('.').pop().toLowerCase();
  const format = type === 'jpg' ? 'jpeg' : type;
  return formats.includes(format) ? format : undefined;
}

function formatSize(bytes) {
  return bytes < 1e6 ? `${(bytes / 1e3).toFixed(bytes < 1e4 ? 1 : 0)} kB` : `${(bytes / 1e6).toFixed(1)} MB`;
}

function formatTime(ms) {
  return ms < 1000 ? `${Math.max(1, Math.round(ms))} ms` : `${(ms / 1000).toFixed(1)} s`;
}

function formatChange(ratio) {
  if (ratio >= 10) return `${Math.round(ratio)}×`;
  const percent = Math.round((ratio - 1) * 100);
  return percent > 0 ? `+${percent}%` : `${percent}%`.replace('-', '−');
}

function setRow(format, { size = '', change = '', time = '', bar = 0, state = 'idle', url }) {
  const row = rows.get(format);
  row.dataset.state = state;
  row.toggleAttribute('data-larger', bar > 1);
  row.querySelector('[data-size]').textContent = size;
  row.querySelector('[data-change]').textContent = change;
  row.querySelector('[data-time]').textContent = time;
  row.querySelector('[data-bar]').style.scale = `${Math.min(1, bar)} 1`;
  row.querySelector('button').disabled = state !== 'done';
  const link = row.querySelector('a');
  if (!link) return;
  link.hidden = !url;
  if (url) link.href = url;
  else link.removeAttribute('href');
}

function draw(image, format) {
  canvas.width = image.width;
  canvas.height = image.height;
  canvas.getContext('2d').putImageData(image, 0, 0);
  const label = rows.get(format).querySelector('[data-name]').textContent;
  canvas.setAttribute('aria-label', `Preview: ${label}`);
  figure.dataset.preview = '';
  rows.forEach((row, name) =>
    row.querySelector('button').setAttribute('aria-pressed', String(name === format)),
  );
}

async function preview(format) {
  const run = currentRun;
  const result = results.get(format);
  try {
    // JPEG XL has patchy browser support, so jSquash decodes the previews too
    result.image ??= await call(format, 'decode', { format, buffer: result.buffer });
    if (run === currentRun) draw(result.image, format);
  } catch {
    if (run === currentRun) message.textContent = 'Could not preview this format.';
  }
}

async function convert() {
  const run = ++currentRun;
  results.forEach(({ url }) => url && URL.revokeObjectURL(url));
  results = new Map();
  rows.forEach((_, format) => setRow(format, { state: 'idle' }));
  plainSizeLabel.textContent = '';
  // Stop work left over from the previous run
  workers.forEach(({ pending }, name) => pending.size && dropWorker(name));

  const file = source;
  const format = formatOf(file);
  if (!format) {
    message.textContent = 'Choose an AVIF, JPEG, JPEG XL, PNG or WebP image.';
    return;
  }

  runButton.disabled = true;
  message.textContent = 'Decoding…';
  try {
    const image = await call('source', 'decode', {
      format,
      buffer: await file.arrayBuffer(),
      maxWidth: Number(widthSelect.value) || undefined,
    });
    if (run !== currentRun) return;

    results.set('original', { image });
    setRow('original', { size: formatSize(file.size), bar: 1, state: 'done' });
    draw(image, 'original');
    message.textContent = 'Loading codecs…';

    // Load the codecs together, then encode one at a time so they don't slow each other down
    const loaded = await Promise.all(
      formats.map((name) =>
        call(name, 'warmUp', { format: name }).then(
          () => true,
          () => false,
        ),
      ),
    );
    if (run !== currentRun) return;
    message.textContent = `Encoding at ${image.width} × ${image.height}…`;
    let failed = 0;
    for (const [i, name] of formats.entries()) {
      if (run !== currentRun) return;
      const ok = loaded[i] && (await encode(name, image, file, run));
      if (!ok) {
        failed++;
        setRow(name, { size: 'Failed' });
      }
    }
    if (run !== currentRun) return;
    message.textContent = failed
      ? `${failed} of ${formats.length} formats failed. Try a smaller width.`
      : `Encoded at ${image.width} × ${image.height}${crossOriginIsolated ? '' : ' on one thread'}. Select a format to preview it.`;
  } catch {
    if (run === currentRun) message.textContent = 'Could not decode this image. Try another file.';
  } finally {
    if (run === currentRun) runButton.disabled = false;
  }
}

async function encode(format, image, file, run) {
  setRow(format, { size: '…', state: 'busy' });
  try {
    const { buffer, time, plainSize } = await call(format, 'encode', { format, image });
    if (run !== currentRun) return true;
    const url = URL.createObjectURL(new Blob([buffer], { type: `image/${format}` }));
    results.set(format, { buffer, url });
    if (plainSize) plainSizeLabel.textContent = ` (${formatSize(plainSize)})`;
    const ratio = buffer.byteLength / (plainSize ?? file.size);
    setRow(format, {
      size: formatSize(buffer.byteLength),
      change: formatChange(ratio),
      time: formatTime(time),
      bar: ratio,
      state: 'done',
      url,
    });
    const link = rows.get(format).querySelector('a');
    const name = (file.name ?? 'raspberries').replace(/\.[^.]+$/, '');
    link.download = `${name}.${format === 'jpeg' ? 'jpg' : format}`;
    return true;
  } catch {
    return run !== currentRun; // A newer run owns the rows now
  }
}

function use(file) {
  if (!file) return;
  source = file;
  runButton.hidden = true;
  convert();
}

runButton.addEventListener('click', async () => {
  runButton.disabled = true;
  try {
    const response = await fetch(runButton.dataset.run);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    use(await response.blob());
  } catch {
    message.textContent = 'The sample photo failed to load. Try your own image.';
    runButton.disabled = false;
  }
});

fileInput.addEventListener('change', () => {
  use(fileInput.files[0]);
  fileInput.value = ''; // Lets the visitor pick the same file again
});
widthSelect.addEventListener('change', () => source && convert());
rows.forEach((row, format) =>
  row.querySelector('button').addEventListener('click', () => preview(format)),
);

root.addEventListener('dragover', (event) => {
  event.preventDefault();
  root.dataset.dragging = '';
});
root.addEventListener('dragleave', (event) => {
  if (!root.contains(event.relatedTarget)) delete root.dataset.dragging;
});
root.addEventListener('drop', (event) => {
  event.preventDefault();
  delete root.dataset.dragging;
  use(event.dataTransfer.files[0]);
});
