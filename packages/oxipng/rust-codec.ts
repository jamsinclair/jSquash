// Copied from shared/rust-codec.ts. Edit that file, then run `pnpm run sync`.
/** What the init functions that wasm-bindgen generates accept. */
export type InitInput =
  RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOptions {
  /** Wasm to use instead of the file jSquash would load. The README names the file. */
  module?: InitInput;
}

export interface ThreadedInitOptions extends InitOptions {
  /** Number of threads to use. Node.js, Deno and Bun only; other environments ignore it. */
  threads?: number;
}

/** Loads one build. `options` is what the user passed to `init`, if anything. */
export type Loader<T> = (options: ThreadedInitOptions) => Promise<T>;

export interface RustCodec<T, Options> {
  init: (options?: Options) => Promise<void>;
  get: () => Promise<T>;
}

interface Settings {
  /** The exported name of `init`, for error messages. */
  name?: string;
  threads?: boolean;
}

/** `init` rejects the `threads` option unless the codec has a threaded build. */
export function createRustCodec<T>(
  load: Loader<T>,
  settings?: Settings & { threads?: false },
): RustCodec<T, InitOptions>;
export function createRustCodec<T>(
  load: Loader<T>,
  settings: Settings & { threads: true },
): RustCodec<T, ThreadedInitOptions>;
export function createRustCodec<T>(
  load: Loader<T>,
  { name = 'init', threads = false }: Settings = {},
): RustCodec<T, ThreadedInitOptions> {
  let ready: Promise<T> | undefined;

  function start(options: ThreadedInitOptions): Promise<T> {
    const next = load(options);
    ready = next;
    // Forget a failed load so the next call can try again
    next.catch(() => {
      if (ready === next) ready = undefined;
    });
    return next;
  }

  async function init(options?: ThreadedInitOptions): Promise<void> {
    await start(readOptions(options, name, threads));
  }

  return { init, get: () => ready ?? start({}) };
}

function readOptions(
  options: unknown,
  name: string,
  allowThreads: boolean,
): ThreadedInitOptions {
  if (options === undefined) return {};
  if (
    options === null ||
    typeof options !== 'object' ||
    Object.getPrototypeOf(options) !== Object.prototype
  ) {
    throw new TypeError(
      `${name}() takes an options object. Replace ${name}(module) with ${name}({ module }).`,
    );
  }
  const { module, threads } = options as ThreadedInitOptions;
  if (threads !== undefined) {
    if (!allowThreads) {
      throw new TypeError(
        `${name}() does not accept threads here. This codec always runs on one thread.`,
      );
    }
    if (!Number.isInteger(threads) || threads < 1) {
      throw new TypeError(`${name}({ threads }) needs a whole number above 0.`);
    }
    if (module !== undefined) {
      throw new TypeError(
        `${name}() takes module or threads, not both. A custom module always runs on one thread.`,
      );
    }
  }
  return { module, threads };
}
