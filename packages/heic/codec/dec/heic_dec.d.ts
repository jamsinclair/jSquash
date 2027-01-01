import type { ModuleFactory } from '../../codec.js';

export interface HEICModule {
  decode(data: BufferSource): ImageData | null;
}

declare var moduleFactory: ModuleFactory<HEICModule>;

export default moduleFactory;
