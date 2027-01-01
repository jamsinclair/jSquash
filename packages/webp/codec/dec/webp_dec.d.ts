import type { ModuleFactory } from '../../codec.js';

export interface WebPModule {
  decode(data: BufferSource): ImageData | null;
}

declare var moduleFactory: ModuleFactory<WebPModule>;

export default moduleFactory;
