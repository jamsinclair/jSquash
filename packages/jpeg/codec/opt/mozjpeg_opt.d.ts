import type { ModuleFactory } from '../../codec.js';

export interface MozJpegOptimiseOptions {
  progressive: boolean;
  /** 0 = strip all markers, 1 = ICC only, 2 = all. */
  copy_markers: number;
}

export interface MozJPEGModule {
  optimise(data: BufferSource, options: MozJpegOptimiseOptions): Uint8Array;
}

declare var moduleFactory: ModuleFactory<MozJPEGModule>;

export default moduleFactory;
