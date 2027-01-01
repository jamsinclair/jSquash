// Copied from shared/codec.ts. Edit that file, then run `pnpm run sync`.
export interface InitOptions {
  /** Compiled wasm to use instead of the file jSquash would load. */
  module?: WebAssembly.Module;
  /** Returns the URL of a codec file. Browsers only. */
  locateFile?: (path: string, prefix: string) => string;
}

export interface ThreadedInitOptions extends InitOptions {
  /** Number of threads to use. Node.js, Deno and Bun only; other environments ignore it. */
  threads?: number;
}

/** The options jSquash passes to the JS that Emscripten generates. */
export interface ModuleOptions {
  noInitialRun?: boolean;
  locateFile?: InitOptions['locateFile'];
  /** Threaded builds only: how many workers to start, and how. */
  threads?: number;
  createWorker?: () => unknown;
  instantiateWasm?: (
    imports: WebAssembly.Imports,
    callback: (
      instance: WebAssembly.Instance,
      module: WebAssembly.Module,
    ) => void,
  ) => WebAssembly.Exports;
}

/** The default export of a codec's JS file. */
export type ModuleFactory<T> = (options?: ModuleOptions) => Promise<T>;

export interface LoadedCodec<T> {
  factory: ModuleFactory<T>;
  /** Left out when the codec JS fetches its own wasm. */
  module?: WebAssembly.Module;
}

/** `options` is what the user passed to `init`. With `module`, there is no wasm to load. */
export type CodecLoader<T> = (
  options: ThreadedInitOptions,
) => Promise<LoadedCodec<T>>;

export interface Codec<T, Options> {
  init: (options?: Options) => Promise<void>;
  get: () => Promise<T>;
}

const REMOVED_OPTIONS = [
  'wasmBinary',
  'instantiateWasm',
  'mainScriptUrlOrBlob',
];

// JavaScript users get no type errors, so reject input that would be ignored
function readOptions(
  options: unknown,
  allowThreads: boolean,
): ThreadedInitOptions {
  if (options === undefined) return {};
  if (
    options === null ||
    typeof options !== 'object' ||
    Object.getPrototypeOf(options) !== Object.prototype
  ) {
    throw new TypeError(
      'init() takes an options object. Replace init(module, options) with init({ module, ...options }).',
    );
  }
  const removed = REMOVED_OPTIONS.find((name) => name in options);
  if (removed) {
    throw new TypeError(
      `init() no longer accepts ${removed}. Use init({ module }) with a compiled WebAssembly.Module.`,
    );
  }
  const { module, threads } = options as ThreadedInitOptions;
  if (threads !== undefined) {
    if (!allowThreads) {
      throw new TypeError(
        'init() does not accept threads here. This codec always runs on one thread.',
      );
    }
    if (!Number.isInteger(threads) || threads < 1) {
      throw new TypeError('init({ threads }) needs a whole number above 0.');
    }
    if (module !== undefined) {
      throw new TypeError(
        'init() takes module or threads, not both. A custom module always runs on one thread.',
      );
    }
  }
  return options;
}

/** `init` rejects the `threads` option unless the codec has a threaded build. */
export function createCodec<T>(load: CodecLoader<T>): Codec<T, InitOptions>;
export function createCodec<T>(
  load: CodecLoader<T>,
  settings: { threads: true },
): Codec<T, ThreadedInitOptions>;
export function createCodec<T>(
  load: CodecLoader<T>,
  settings?: { threads: true },
): Codec<T, ThreadedInitOptions> {
  let instance: Promise<T> | undefined;

  async function start({
    module,
    threads,
    ...options
  }: ThreadedInitOptions): Promise<T> {
    const loaded = await load({ module, threads });
    const wasm = module ?? loaded.module;
    return loaded.factory({
      noInitialRun: true,
      ...(wasm && {
        instantiateWasm(
          imports: WebAssembly.Imports,
          callback: (
            instance: WebAssembly.Instance,
            module: WebAssembly.Module,
          ) => void,
        ) {
          const wasmInstance = new WebAssembly.Instance(wasm, imports);
          // Threads need the module as well
          callback(wasmInstance, wasm);
          return wasmInstance.exports;
        },
      }),
      ...options,
    });
  }

  function set(options: ThreadedInitOptions): Promise<T> {
    const next = start(options);
    instance = next;
    // Forget a failed load so the next call can try again
    next.catch(() => {
      if (instance === next) instance = undefined;
    });
    return next;
  }

  async function init(options?: ThreadedInitOptions): Promise<void> {
    await set(readOptions(options, settings?.threads === true));
  }

  return { init, get: () => instance ?? set({}) };
}
