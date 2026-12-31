import type { InitInput } from './codec/pkg/squoosh_oxipng.js';

export interface InitOptions {
  /** Wasm to use instead of the file jSquash would load: codec/pkg/squoosh_oxipng_bg.wasm */
  module?: InitInput;
  /** Number of threads to use. Node.js, Deno and Bun only; other environments ignore it. */
  threads?: number;
}

/** Loads one build. `options` is what the user passed to `init`, if anything. */
export type Loader<T> = (options: InitOptions) => Promise<T>;

export function createRustCodec<T>(load: Loader<T>) {
  let ready: Promise<T> | undefined;

  function start(options: InitOptions): Promise<T> {
    const next = load(options);
    ready = next;
    // Forget a failed load so the next call can try again
    next.catch(() => {
      if (ready === next) ready = undefined;
    });
    return next;
  }

  async function init(options?: InitOptions): Promise<void> {
    await start(readOptions(options));
  }

  return { init, get: () => ready ?? start({}) };
}

function readOptions(options: unknown): InitOptions {
  if (options === undefined) return {};
  if (
    options !== null &&
    typeof options === 'object' &&
    Object.getPrototypeOf(options) === Object.prototype
  ) {
    const { module, threads } = options as InitOptions;
    if (threads !== undefined) {
      if (!Number.isInteger(threads) || threads < 1) {
        throw new TypeError('init({ threads }) needs a whole number above 0.');
      }
      if (module !== undefined) {
        throw new TypeError(
          'init() takes module or threads, not both. A custom module always runs on one thread.',
        );
      }
    }
    return { module, threads };
  }
  throw new TypeError(
    'init() takes an options object. Replace init(module) with init({ module }).',
  );
}
