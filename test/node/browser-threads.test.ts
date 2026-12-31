import test from 'ava';
import { readFile } from 'node:fs/promises';
import { Worker as NodeWorker } from 'node:worker_threads';

// Runs the browser builds of the threaded encoders, with Node.js workers in
// place of browser ones

let started = 0;
let failNext = false;

class BrowserWorker {
  onmessage?: (event: { data: unknown }) => void;
  worker: NodeWorker;

  constructor(url: URL) {
    started++;
    const file = failNext ? './missing.js' : '../../encode-thread.node.js';
    this.worker = new NodeWorker(new URL(file, url), { execArgv: [] });
    this.worker.on('message', (data) => this.onmessage?.({ data }));
    this.worker.once('message', () => this.worker.unref());
  }
  addEventListener(type: string, listener: (event: unknown) => void) {
    this.worker.on(type, listener);
  }
  postMessage(data: unknown) {
    this.worker.postMessage(data);
  }
  terminate() {
    this.worker.terminate();
  }
}

const scope = globalThis as any;
scope.Worker = BrowserWorker;
scope.fetch = async (url: string | URL) =>
  new Response(new Uint8Array(await readFile(new URL(url))), {
    headers: { 'Content-Type': 'application/wasm' },
  });
Object.defineProperty(scope, 'navigator', {
  value: { hardwareConcurrency: 2, userAgent: 'Chrome' },
});
// The browser builds don't start threads when they detect Node.js
Object.defineProperty(process, 'release', { value: { name: 'browser' } });

const packageFile = (file: string) =>
  new URL(`../../node_modules/@jsquash/${file}`, import.meta.url);

const image = {
  data: new Uint8ClampedArray(4 * 64 * 64).map((_, i) => (i * 7) % 251),
  width: 64,
  height: 64,
  colorSpace: 'srgb' as const,
};

for (const name of ['avif', 'jxl']) {
  test.serial(`${name}: calling init() again reuses the threads`, async (t) => {
    const { default: encode, init } = await import(
      packageFile(`${name}/encode.js`).href
    );
    started = 0;

    // A failed start falls back to one thread, and the next init() tries again
    failNext = true;
    await init();
    failNext = false;
    t.is(started, 2);
    const single = await encode(image);
    t.true(single.byteLength > 0);

    started = 0;
    await Promise.all([init(), init()]);
    const first = await encode(image);
    t.is(started, 2);

    await init();
    const second = await encode(image);
    t.is(started, 2);
    t.deepEqual(new Uint8Array(second), new Uint8Array(first));
  });
}

test.serial('oxipng: uses one thread when the workers fail', async (t) => {
  // optimise() only starts threads inside a web worker
  scope.self = scope;
  scope.ImageData ??= class {};
  scope.WorkerGlobalScope = class {
    static [Symbol.hasInstance]() {
      return true;
    }
  };
  const { default: optimise } = await import(
    packageFile('oxipng/optimise.js').href
  );
  const png = await readFile(
    new URL('../../fixtures/test.png', import.meta.url),
  );

  started = 0;
  failNext = true;
  const output = await optimise(png);
  failNext = false;
  t.is(started, 2);
  t.deepEqual([...new Uint8Array(output).slice(1, 4)], [0x50, 0x4e, 0x47]);
});

test('avif and jxl give webpack different names for their workers', async (t) => {
  const names = await Promise.all(
    ['avif', 'jxl'].map(async (name) => {
      const source = await readFile(packageFile(`${name}/encode.js`), 'utf8');
      return source.match(/webpackChunkName: "([^"]+)"/)?.[1];
    }),
  );
  t.deepEqual(names, ['jsquash-avif-worker', 'jsquash-jxl-worker']);
});

test('the oxipng worker never leads back to a file that starts it', async (t) => {
  // Turbopack hangs on that loop, and webpack needs full file names
  const seen = new Set<string>();
  const visit = async (url: URL): Promise<void> => {
    if (seen.has(url.href)) return;
    seen.add(url.href);
    const source = await readFile(url, 'utf8');
    t.notRegex(source, /new Worker\(/, url.href);
    const imports = source.matchAll(/(?:from |import\()'(\.[^']+)'/g);
    await Promise.all(
      [...imports].map(([, file]) => visit(new URL(file, url))),
    );
  };
  await visit(packageFile('oxipng/thread-worker.js'));
  t.is(seen.size, 3);
});
