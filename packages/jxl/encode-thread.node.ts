import { runThread } from './threads.node.js';

runThread(() => import('./codec/enc/jxl_enc_mt_simd.js'));
