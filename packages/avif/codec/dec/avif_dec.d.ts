import type { ModuleFactory } from '../../codec.js';
import type { DecodedImage } from '../../decoded-image.js';

export interface AVIFModule {
  decode(data: BufferSource, bitDepth: 10 | 12 | 16): { data: Uint16Array, height: number, width: number } | null;
  decode(data: BufferSource, bitDepth: 8): DecodedImage | null;
  decode(data: BufferSource, bitDepth: 8 | 10 | 12 | 16): { data: Uint16Array, height: number, width: number } | DecodedImage | null;
}

declare var moduleFactory: ModuleFactory<AVIFModule>;

export default moduleFactory;
