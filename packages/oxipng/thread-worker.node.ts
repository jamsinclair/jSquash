import { parentPort, workerData } from 'node:worker_threads';
import init, {
  wbg_rayon_start_worker,
} from './codec/pkg-parallel/squoosh_oxipng.node.js';

const { module, memory, receiver } = workerData;

await init({ module_or_path: module, memory });
parentPort?.postMessage('ready');
// Blocks this thread, which waits here for work
wbg_rayon_start_worker(receiver);
