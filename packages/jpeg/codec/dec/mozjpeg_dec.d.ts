import type { ModuleFactory } from '../../codec.js';

export interface MozJPEGModule {
  decode(data: BufferSource, preserveOrientation: boolean): ImageData | null;
}

declare var moduleFactory: ModuleFactory<MozJPEGModule>;

export default moduleFactory;
