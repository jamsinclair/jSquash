import { formatChange, formatSize, formatTime, setRow } from './rows.js';

const root = document.querySelector('#gif-demo');
const $ = (selector) => root.querySelector(selector);

const fileInput = $('input[type=file]');
const runButton = $('[data-run]');
const image = $('img');
const message = $('[data-message]');
const rows = new Map([...root.querySelectorAll('[data-format]')].map((row) => [row.dataset.format, row]));

const urls = new Map();
let worker;

function preview(id) {
  const label = rows.get(id).querySelector('[data-name]').textContent;
  image.src = urls.get(id);
  image.alt = `Preview: ${label}`;
  rows.forEach((row, name) =>
    row.querySelector('button').setAttribute('aria-pressed', String(name === id)),
  );
}

function convert(file) {
  if (file.type !== 'image/gif') {
    message.textContent = 'Choose a GIF.';
    return;
  }

  worker?.terminate(); // Stops work left over from the previous GIF
  worker = undefined;
  runButton.hidden = true;

  urls.forEach((url) => URL.revokeObjectURL(url));
  urls.clear();
  rows.forEach((row) => setRow(row, {}));
  urls.set('original', URL.createObjectURL(file));
  setRow(rows.get('original'), { size: formatSize(file.size), bar: 1, state: 'done' });
  preview('original');
  message.textContent = 'Decoding…';

  const current = new Worker(new URL('./gif.worker.js', import.meta.url), { type: 'module' });
  worker = current;
  let details;

  const fail = () => {
    current.terminate();
    rows.forEach((row) => row.dataset.state !== 'done' && setRow(row, { size: 'Failed' }));
    message.textContent = 'Could not convert this GIF. Try another one.';
  };
  const handlers = {
    decoded({ width, height, frames }) {
      details = `${frames} ${frames === 1 ? 'frame' : 'frames'} at ${width} × ${height}`;
      message.textContent = `Encoding ${details}…`;
    },
    encoding({ id }) {
      setRow(rows.get(id), { size: '…', state: 'busy' });
    },
    encoded({ id, buffer, time }) {
      const url = URL.createObjectURL(new Blob([buffer], { type: 'image/webp' }));
      const ratio = buffer.byteLength / file.size;
      urls.set(id, url);
      setRow(rows.get(id), {
        size: formatSize(buffer.byteLength),
        change: formatChange(ratio),
        time: formatTime(time),
        bar: ratio,
        state: 'done',
        url,
      });
      const name = (file.name ?? 'fruit-salad').replace(/\.[^.]+$/, '');
      rows.get(id).querySelector('a').download = `${name}-${id}.webp`;
    },
    done() {
      current.terminate();
      message.textContent = `Converted ${details}. Select a result to preview it.`;
    },
    failed: fail,
  };
  current.onmessage = ({ data }) => current === worker && handlers[data.type](data);
  current.onerror = () => current === worker && fail();
  current.postMessage(file);
}

runButton.addEventListener('click', async () => {
  runButton.disabled = true;
  try {
    const response = await fetch(runButton.dataset.run);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const file = await response.blob();
    if (!worker) convert(file); // Keeps a GIF the visitor chose in the meantime
  } catch {
    message.textContent = 'The sample GIF failed to load. Try your own GIF.';
    runButton.disabled = false;
  }
});

fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) convert(fileInput.files[0]);
  fileInput.value = ''; // Lets the visitor pick the same file again
});
rows.forEach((row, id) => row.querySelector('button').addEventListener('click', () => preview(id)));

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
  if (event.dataTransfer.files[0]) convert(event.dataTransfer.files[0]);
});
