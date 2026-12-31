// Copied from shared/read-wasm.node.ts. Edit that file, then run `pnpm run sync`.
import { readFile } from 'node:fs/promises';

/** `getUrl` is a function so that a bad URL in a bundle gives this error too. */
export async function readWasm(
  packageName: string,
  file: string,
  getUrl: () => URL,
): Promise<WebAssembly.Module> {
  try {
    return await WebAssembly.compile(await readFile(getUrl()));
  } catch (cause) {
    const error = new Error(
      `${packageName} could not load ${file}. If you bundle your server, keep ${packageName} external or pass the file to init({ module }).`,
    );
    throw Object.assign(error, { cause });
  }
}
