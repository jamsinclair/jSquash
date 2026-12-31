# Bundler tests

Builds a small app with each bundler, runs it in headless Chromium, and checks the jSquash packages. It copies `packages/*/dist` into `node_modules` each time it runs, so build the packages first.

Not part of CI or the normal test run. It has its own `package.json` and lockfile.

## Run

From the repo root:

```sh
pnpm run build
cd test/bundlers
pnpm install --frozen-lockfile --ignore-scripts
pnpm test
```

Run one bundler with `--only`. The names are `webpack`, `vite`, `rollup`, `next-turbopack` and `next-webpack`:

```sh
node run.mjs --only webpack
```

The first run needs Chromium for Playwright. Install it with `pnpm exec playwright install chromium` if it is missing.

The script exits non-zero if any check fails. Build logs go to `.tmp/logs`.

## What it checks

- The build finishes. Each build gets 60 seconds. On timeout the whole process tree is stopped and the build counts as a failure.
- Each encoder returns output of the right format.
- Six calls at once give the same bytes as six calls in a row.
- Threads start inside the web worker, and calling `init()` again starts no more.
- Rollup skips the thread checks for oxipng. The asset plugin can't bundle its worker, so it should fall back to one thread.
- Next.js server routes return output. Turbopack runs with no config. Webpack runs with the codecs in `serverExternalPackages`.

Turbopack gets two builds, one for avif and jxl and one for oxipng, so a hang in one does not hide the other.

## Environment variables

- `JSQ_BUILD_TIMEOUT_MS` sets the build limit. The default is 60000.
- `JSQ_RUN_TIMEOUT_MS` sets how long a page may take to report. The default is 90000.
