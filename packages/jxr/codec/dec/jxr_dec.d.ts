import type { ModuleFactory } from '../../codec.js';
import type { ImageDataFloat32 } from '../../meta.js';

export interface JXRModule {
  decode(
    data: BufferSource,
    bitDepth: 8 | 32,
  ): ImageData | ImageDataFloat32 | null;
}

declare var moduleFactory: ModuleFactory<JXRModule>;

export default moduleFactory;
