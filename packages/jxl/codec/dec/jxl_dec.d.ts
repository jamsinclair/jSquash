import type { ModuleFactory } from '../../codec.js';

export interface JXLModule {
  decode(data: BufferSource): ImageData | null;
}

declare var moduleFactory: ModuleFactory<JXLModule>;

export default moduleFactory;
