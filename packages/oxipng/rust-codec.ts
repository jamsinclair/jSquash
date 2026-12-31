import type { InitInput } from './codec/pkg/squoosh_oxipng.js';

export interface InitOptions {
  /** Wasm to use instead of the file jSquash would load: codec/pkg/squoosh_oxipng_bg.wasm */
  module?: InitInput;
}

/** Loads one build. `module` is what the user passed to `init`, if anything. */
export type Loader<T> = (module: InitInput | undefined) => Promise<T>;

export function createRustCodec<T>(load: Loader<T>) {
  let ready: Promise<T> | undefined;

  function start(module: InitInput | undefined): Promise<T> {
    const next = load(module);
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

  return { init, get: () => ready ?? start(undefined) };
}

function readOptions(options: unknown): InitInput | undefined {
  if (options === undefined) return undefined;
  if (
    options !== null &&
    typeof options === 'object' &&
    Object.getPrototypeOf(options) === Object.prototype
  ) {
    return (options as InitOptions).module;
  }
  throw new TypeError(
    'init() takes an options object. Replace init(module) with init({ module }).',
  );
}
