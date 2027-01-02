import type { ModuleFactory } from '../../codec.js';
import type { DecodedImage } from '../../decoded-image.js';

export interface HEICModule {
  decode(data: BufferSource): DecodedImage | null;
}

declare var moduleFactory: ModuleFactory<HEICModule>;

export default moduleFactory;
