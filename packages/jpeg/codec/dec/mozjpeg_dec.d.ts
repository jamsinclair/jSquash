import type { ModuleFactory } from '../../codec.js';
import type { DecodedImage } from '../../decoded-image.js';

export interface MozJPEGModule {
  decode(data: BufferSource, preserveOrientation: boolean): DecodedImage | null;
}

declare var moduleFactory: ModuleFactory<MozJPEGModule>;

export default moduleFactory;
