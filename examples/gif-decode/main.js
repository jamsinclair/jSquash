/**
 * To run this example:
 * 1. Run `pnpm install` and `pnpm run build` in the root of the repo
 * 2. Run `npx serve .` in the root of the repo
 * 3. Open /examples/gif-decode/ on the server it starts
 */
import { decode, decodeAnimated, isAnimated } from '../../packages/gif/dist/index.js';

const THUMB_HEIGHT = 80;

const fileInput = document.querySelector('input[type="file"]');
const status = document.querySelector('#status');
const singleSection = document.querySelector('#single-frame-section');
const singleCanvas = document.querySelector('#single-canvas');
const animSection = document.querySelector('#animation-section');
const animCanvas = document.querySelector('#anim-canvas');
const playBtn = document.querySelector('#play-btn');
const frameInfo = document.querySelector('#frame-info');
const filmstrip = document.querySelector('#filmstrip');

let frames = [];
let frameIndex = 0;
let timer = null;

function drawImageData(canvas, imageData) {
  canvas.width = imageData.width;
  canvas.height = imageData.height;
  canvas.getContext('2d').putImageData(imageData, 0, 0);
}

function showFrame(index) {
  const { imageData, duration } = frames[index];
  frameIndex = index;
  drawImageData(animCanvas, imageData);
  frameInfo.textContent = `Frame ${index + 1} of ${frames.length}, ${duration}ms`;
}

function play() {
  playBtn.textContent = 'Pause';
  clearTimeout(timer);
  timer = setTimeout(() => {
    showFrame((frameIndex + 1) % frames.length);
    play();
  }, frames[frameIndex].duration);
}

function pause() {
  playBtn.textContent = 'Play';
  clearTimeout(timer);
  timer = null;
}

function createThumbnail({ imageData }, index) {
  const canvas = document.createElement('canvas');
  drawImageData(canvas, imageData);
  canvas.style.height = `${THUMB_HEIGHT}px`;

  const button = document.createElement('button');
  button.append(canvas, `Frame ${index + 1}`);
  button.addEventListener('click', () => {
    pause();
    showFrame(index);
  });
  return button;
}

async function handleFile(file) {
  pause();
  singleSection.hidden = true;
  animSection.hidden = true;
  status.textContent = 'Decoding...';

  try {
    const data = await file.arrayBuffer();
    const imageData = await decode(data);
    drawImageData(singleCanvas, imageData);
    singleSection.hidden = false;

    const size = `${imageData.width}x${imageData.height}`;
    if (!(await isAnimated(data))) {
      status.textContent = `Still GIF, ${size}`;
      return;
    }

    ({ frames } = await decodeAnimated(data));
    status.textContent = `Animated GIF, ${size}, ${frames.length} frames`;
    filmstrip.replaceChildren(...frames.map(createThumbnail));
    animSection.hidden = false;
    showFrame(0);
    play();
  } catch (error) {
    console.error(error);
    status.textContent = `Error: ${error.message}`;
  }
}

playBtn.addEventListener('click', () => (timer === null ? play() : pause()));
fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) handleFile(fileInput.files[0]);
});
