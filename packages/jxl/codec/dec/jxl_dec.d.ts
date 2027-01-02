import type { ModuleFactory } from '../../codec.js';
import type { DecodedImage } from '../../decoded-image.js';

export interface JXLModule {
  decode(data: BufferSource): DecodedImage | null;
}

declare var moduleFactory: ModuleFactory<JXLModule>;

export default moduleFactory;
