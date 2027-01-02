import type { ModuleFactory } from '../../codec.js';
import type { DecodedImage } from '../../decoded-image.js';

export interface QOIModule {
  decode(data: BufferSource): DecodedImage | null;
}

declare var moduleFactory: ModuleFactory<QOIModule>;

export default moduleFactory;
