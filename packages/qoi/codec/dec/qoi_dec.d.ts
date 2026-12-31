import type { ModuleFactory } from '../../codec.js';

export interface QOIModule {
  decode(data: BufferSource): ImageData | null;
}

declare var moduleFactory: ModuleFactory<QOIModule>;

export default moduleFactory;
