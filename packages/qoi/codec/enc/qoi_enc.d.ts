import type { ModuleFactory } from '../../codec.js';

export interface QOIModule {
  encode(data: BufferSource, width: number, height: number): Uint8Array | null;
}

declare var moduleFactory: ModuleFactory<QOIModule>;

export default moduleFactory;
