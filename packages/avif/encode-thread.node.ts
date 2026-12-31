import { runThread } from './threads.node.js';

runThread(() => import('./codec/enc/avif_enc_mt_simd.js'));
