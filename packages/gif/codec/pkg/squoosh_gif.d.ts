/* tslint:disable */
/* eslint-disable */

/**
 * Draws one frame at a time onto a canvas the size of the whole image.
 */
export class GifDecoder {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * `max_pixels` limits the size of the image and of each frame.
     */
    constructor(data: Uint8Array | number[], max_pixels: number);
    /**
     * Returns undefined after the last frame. If the file is damaged, the last
     * frame is the one before the damage. Throws if there are no frames at all.
     */
    next_frame(): import('../../decoded-image.js').DecodedImage | undefined;
    /**
     * Milliseconds to show the frame that `next_frame` last returned.
     */
    readonly duration: number;
    /**
     * Times to play the animation, or 0 for forever. Read it after the last frame.
     */
    readonly loop_count: number;
}

/**
 * Encodes an animation from one full-size RGBA frame at a time.
 */
export class GifEncoder {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * `rgba` must hold `width * height` pixels. `duration` is in milliseconds.
     */
    add_frame(rgba: Uint8Array | number[], duration: number): void;
    finish(): Uint8Array;
    /**
     * `loop_count` is the times to play the animation, or 0 for forever.
     */
    constructor(width: number, height: number, loop_count: number);
}

/**
 * Reads up to the second frame without decoding any pixels.
 */
export function is_animated(data: Uint8Array | number[]): boolean;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_gifdecoder_free: (a: number, b: number) => void;
    readonly __wbg_gifencoder_free: (a: number, b: number) => void;
    readonly gifdecoder_duration: (a: number) => number;
    readonly gifdecoder_loop_count: (a: number) => number;
    readonly gifdecoder_new: (a: number, b: number, c: number) => [number, number, number];
    readonly gifdecoder_next_frame: (a: number) => [number, number, number];
    readonly gifencoder_add_frame: (a: number, b: number, c: number, d: number) => [number, number];
    readonly gifencoder_finish: (a: number) => [number, number, number, number];
    readonly gifencoder_new: (a: number, b: number, c: number) => [number, number, number];
    readonly is_animated: (a: number, b: number) => [number, number, number];
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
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
