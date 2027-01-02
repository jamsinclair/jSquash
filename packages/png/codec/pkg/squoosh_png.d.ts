/* tslint:disable */
/* eslint-disable */

export class ImageDataRGBA16 {
    private constructor();
    free(): void;
    [Symbol.dispose](): void;
    readonly data: Uint16Array;
    readonly height: number;
    readonly width: number;
}

export function decode(data: Uint8Array | number[]): import('../../decoded-image.js').DecodedImage;

export function decode_rgba16(data: Uint8Array | number[]): ImageDataRGBA16;

export function encode(data: Uint8Array | number[], width: number, height: number, bit_depth: number): Uint8Array;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_imagedatargba16_free: (a: number, b: number) => void;
    readonly decode: (a: number, b: number) => any;
    readonly decode_rgba16: (a: number, b: number) => number;
    readonly encode: (a: number, b: number, c: number, d: number, e: number) => [number, number];
    readonly imagedatargba16_data: (a: number) => any;
    readonly imagedatargba16_height: (a: number) => number;
    readonly imagedatargba16_width: (a: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
