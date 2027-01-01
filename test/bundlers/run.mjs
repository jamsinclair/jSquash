// Builds each test app with each bundler, runs it in headless Chromium, and
// prints a pass/fail table. Exits non-zero if any check fails.
//
//   node run.mjs                 run everything
//   node run.mjs --only webpack  run one bundler (webpack, vite, rollup,
//                                next-turbopack or next-webpack)
import { existsSync, mkdirSync, copyFileSync, cpSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { chromium } from 'playwright';
import { freePort, runWithLimit, startProcess, waitForHttp } from './lib/proc.mjs';
import { serveFolder } from './lib/serve.mjs';
import { formats } from './lib/formats.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const bin = (name) => path.join(root, 'node_modules', '.bin', name);
const tmp = path.join(root, '.tmp');
const BUILD_TIMEOUT_MS = Number(process.env.JSQ_BUILD_TIMEOUT_MS ?? 60000);
const RUN_TIMEOUT_MS = Number(process.env.JSQ_RUN_TIMEOUT_MS ?? 90000);
const ALL = ['avif', 'jxl', 'oxipng'];

// Each suite is one build. Next.js with Turbopack gets two suites, so an
// oxipng hang can't stop the avif and jxl results.
const suites = [
  {
    id: 'webpack',
    bundler: 'webpack',
    label: 'webpack',
    cwd: root,
    cmd: bin('webpack'),
    args: ['--config', 'apps/vanilla/webpack.config.mjs'],
    out: path.join(tmp, 'webpack'),
    copyHtml: true,
    codecs: ALL,
    routes: [],
  },
  {
    id: 'vite',
    bundler: 'vite',
    label: 'vite',
    cwd: root,
    cmd: bin('vite'),
    args: ['build', '--config', 'apps/vanilla/vite.config.mjs'],
    out: path.join(tmp, 'vite'),
    codecs: ALL,
    routes: [],
  },
  {
    id: 'rollup',
    bundler: 'rollup',
    label: 'rollup',
    cwd: root,
    cmd: bin('rollup'),
    args: ['-c', 'apps/vanilla/rollup.config.mjs'],
    // The asset plugin doesn't bundle the oxipng worker's imports, so its
    // threads can't start and it should fall back to one thread
    oneThread: ['oxipng'],
    out: path.join(tmp, 'rollup'),
    copyHtml: true,
    codecs: ALL,
    routes: [],
  },
  {
    id: 'next-turbopack-codecs',
    bundler: 'next-turbopack',
    label: 'next turbopack',
    app: path.join(root, 'apps', 'next-codecs'),
    cmd: bin('next'),
    buildArgs: ['build', '--turbopack'],
    codecs: ['avif', 'jxl'],
    routes: ['avif', 'jxl'],
  },
  {
    id: 'next-turbopack-oxipng',
    bundler: 'next-turbopack',
    label: 'next turbopack',
    app: path.join(root, 'apps', 'next-oxipng'),
    cmd: bin('next'),
    buildArgs: ['build', '--turbopack'],
    codecs: ['oxipng'],
    routes: ['oxipng'],
  },
  {
    id: 'next-webpack',
    bundler: 'next-webpack',
    label: 'next webpack',
    app: path.join(root, 'apps', 'next-webpack'),
    cmd: bin('next'),
    buildArgs: ['build', '--webpack'],
    codecs: ALL,
    routes: ALL,
  },
];

const entries = { avif: 'encode.js', jxl: 'encode.js', oxipng: 'optimise.js' };
const missing = Object.keys(entries).filter(
  (name) => !existsSync(path.join(root, '..', '..', 'packages', name, 'dist', entries[name])),
);
if (missing.length) {
  console.error(`Missing dist folders for ${missing.join(', ')}. Run pnpm run build at the repo root first.`);
  process.exit(2);
}

// Copy the packages, as npm would. Next.js doesn't treat linked folders as
// external packages.
for (const name of ALL) {
  const target = path.join(root, 'node_modules', '@jsquash', name);
  rmSync(target, { recursive: true, force: true });
  cpSync(path.join(root, '..', '..', 'packages', name, 'dist'), target, { recursive: true });
}

const only = process.argv.indexOf('--only');
const filter = only === -1 ? undefined : process.argv[only + 1];
if (only !== -1 && !suites.some((s) => s.bundler === filter || s.id === filter)) {
  console.error(`Unknown bundler "${filter}". Use one of: ${[...new Set(suites.map((s) => s.bundler))].join(', ')}`);
  process.exit(2);
}
const selected = suites.filter((s) => !filter || s.bundler === filter || s.id === filter);

const firstLine = (text = '') => String(text).split('\n').find((line) => line.trim()) ?? '';
const tail = (text, lines = 12) => text.trim().split('\n').slice(-lines).join('\n');

// Builds one suite. Returns { ok, status, seconds, output }.
async function build(suite) {
  const started = Date.now();
  const args = suite.app ? suite.buildArgs : suite.args;
  const result = await runWithLimit(suite.cmd, args, {
    cwd: suite.app ?? suite.cwd,
    timeoutMs: BUILD_TIMEOUT_MS,
  });
  const seconds = Math.round((Date.now() - started) / 1000);
  mkdirSync(path.join(tmp, 'logs'), { recursive: true });
  writeFileSync(path.join(tmp, 'logs', `${suite.id}-build.log`), result.output);
  if (result.timedOut) {
    const note = `timed out after ${BUILD_TIMEOUT_MS / 1000}s`;
    return { ok: false, status: 'timeout', seconds, output: `${note}\n${result.output}` };
  }
  if (result.code !== 0) return { ok: false, status: 'fail', seconds, output: result.output };
  if (suite.copyHtml) {
    copyFileSync(path.join(root, 'apps', 'vanilla', 'index.html'), path.join(suite.out, 'index.html'));
  }
  return { ok: true, status: 'pass', seconds, output: result.output };
}

// Loads the page and waits for the worker report
async function runPage(browser, url) {
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => window.__jsquash !== undefined, undefined, {
      timeout: RUN_TIMEOUT_MS,
    });
    return { report: await page.evaluate(() => window.__jsquash), pageErrors };
  } catch (error) {
    return { error: `no result: ${firstLine(error.message)}`, pageErrors };
  } finally {
    await context.close();
  }
}

// Calls the server routes of a Next.js app
async function checkRoutes(base, codecs) {
  const results = {};
  for (const codec of codecs) {
    try {
      const response = await fetch(`${base}/api/encode?codec=${codec}`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      results[codec] = response.status === 200 && bytes.length > 0 && formats[codec](bytes);
    } catch (error) {
      results[codec] = false;
    }
  }
  return results;
}

// Serves the build, runs the checks, and returns the rows for this suite
async function runSuite(suite, browser) {
  const built = await build(suite);
  const rows = [];
  const notes = [];
  let base;
  let stopServer = async () => {};
  if (built.ok) {
    const port = await freePort();
    base = `http://localhost:${port}`;
    if (suite.app) {
      const server = startProcess(bin('next'), ['start', '-p', String(port)], { cwd: suite.app });
      stopServer = async () => server.kill();
      if (!(await waitForHttp(base, 60000))) {
        notes.push(`next start did not answer: ${tail(server.output(), 4)}`);
      }
    } else {
      const server = await serveFolder(suite.out, port);
      stopServer = () => new Promise((resolve) => server.close(resolve));
    }
  }

  let report;
  let routes = {};
  try {
    if (built.ok) {
      const page = await runPage(browser, `${base}/`);
      report = page.report;
      if (page.error) notes.push(page.error);
      if (page.pageErrors?.length) notes.push(`page errors: ${page.pageErrors.join('; ')}`);
      if (report?.fatal) notes.push(`worker: ${report.fatal}`);
      if (suite.routes.length) routes = await checkRoutes(base, suite.routes);
    }
  } finally {
    await stopServer();
  }

  for (const codec of suite.codecs) {
    const row = { bundler: suite.label, codec, build: built.status, encode: '-', concurrent: '-', threads: '-', initReuse: '-', route: '-' };
    if (built.ok && report && !report.fatal) {
      const r = report.codecs?.[codec];
      if (r && !r.error) {
        row.encode = r.encode;
        row.concurrent = r.concurrent;
        if (!suite.oneThread?.includes(codec)) {
          row.threads = r.threads && report.isolated;
          row.initReuse = r.initReuse;
        }
        if (!report.isolated) notes.push(`${suite.label} ${codec}: page is not cross-origin isolated`);
      } else {
        notes.push(`${suite.label} ${codec}: ${r?.error ?? 'no report for this codec'}`);
      }
    }
    if (suite.routes.includes(codec) && built.ok) row.route = routes[codec] ?? false;
    const cells = [row.encode, row.concurrent, row.threads, row.initReuse, row.route];
    const checked = cells.filter((cell) => cell !== '-');
    row.result = row.build === 'pass' && checked.length > 0 && checked.every((cell) => cell === true) ? 'PASS' : 'FAIL';
    rows.push({ ...row, seconds: built.seconds });
  }
  return { rows, notes, buildOutput: built.ok ? '' : built.output, buildStatus: built.status, seconds: built.seconds };
}

const started = Date.now();
const browser = await chromium.launch({ headless: true });
let results;
try {
  results = await Promise.all(selected.map((suite) => runSuite(suite, browser)));
} finally {
  await browser.close();
}

const headers = ['Bundler', 'Codec', 'Build', 'Encode', 'Concurrent', 'Threads', 'Init reuse', 'Route', 'Result'];
const keys = ['bundler', 'codec', 'build', 'encode', 'concurrent', 'threads', 'initReuse', 'route', 'result'];
const cell = (value) => (value === true ? 'pass' : value === false ? 'fail' : String(value));
const table = [headers, ...results.flatMap((r) => r.rows.map((row) => keys.map((key) => cell(row[key]))))];
const widths = headers.map((_, i) => Math.max(...table.map((line) => line[i].length)));
for (const line of table) {
  console.log(line.map((text, i) => text.padEnd(widths[i])).join('  ').trimEnd());
}

console.log('');
console.log('Build time (seconds):');
for (const [i, suite] of selected.entries()) {
  console.log(`  ${suite.id.padEnd(24)} ${results[i].seconds}s ${results[i].buildStatus}`);
}

const problems = results.flatMap((r, i) => {
  const lines = [];
  if (r.buildOutput) lines.push(`${selected[i].id}: build ${r.buildStatus}\n${tail(r.buildOutput)}`);
  for (const note of r.notes) lines.push(`${selected[i].id}: ${note}`);
  return lines;
});
if (problems.length) {
  console.log('');
  console.log('Details:');
  for (const line of problems) console.log(line.split('\n').map((text) => `  ${text}`).join('\n'));
}

const failed = results.some((r) => r.rows.some((row) => row.result !== 'PASS'));
console.log('');
console.log(`${failed ? 'FAILED' : 'PASSED'} in ${Math.round((Date.now() - started) / 1000)}s`);
process.exit(failed ? 1 : 0);
