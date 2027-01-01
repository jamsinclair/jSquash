# AGENTS.md

jSquash publishes WebAssembly image codecs from Squoosh as separate `@jsquash/*` npm packages.

## Direction

- Users import a function and call it, without `init`, Wasm paths or bundler config. Support browsers, Web Workers, Node.js 20+, Deno, Bun and Cloudflare Workers.
- Reproduce a problem before fixing it, then choose the simplest fix.
- Follow existing conventions, and check whether sibling packages have the same bug.
- Cloudflare Workers have little memory. Avoid copying pixel buffers, and respect `byteOffset` and `byteLength` on views.
- Avoid breaking changes. If you need one, call it out in the PR and changelog.

## Layout

- `packages/*`: the codecs. Packages with a `Cargo.toml` use Rust with wasm-bindgen. The others use C/C++ with Emscripten.
- `shared/`: source for files copied into packages. Edit here, then run `pnpm run sync`. To add a copy to a package, create the file with the line `// Copied from shared/` and sync. Don't edit files that start with `// Copied from shared/`.
- `tools/`: Docker builds for the codecs, and the sync script.
- `test/node`: AVA tests. `test/types`: type checks for each environment. `test/bundlers`: bundler tests you run by hand (see its README).
- `website/`: Astro site with its own lockfile. It installs jSquash from npm, so your workspace changes don't show up there.

Inside a package:

- Put logic in `encode.core.ts`. Limit `encode.ts` (browser), `encode.node.ts` and `encode.workerd.ts` to choosing and loading the Wasm. `decode` follows the same pattern.
- `exports` in `package.json` maps each environment to its file. If you change loading code, test each environment you affect.
- `meta.ts` holds the default options.
- avif, jxl and oxipng have threaded builds. Keep their fallback to one thread for when workers can't start.

## Commands

```sh
pnpm install
pnpm run build       # sync, then compile TypeScript to packages/*/dist
pnpm test            # type checks and AVA tests
pnpm run lint        # pnpm run format fixes prettier errors
pnpm run website     # website dev server
```

- Tests import `packages/*/dist`, so build before you test.
- Run one test file: `cd test && pnpm exec tsc && pnpm exec ava dist/node/qoi.test.js`
- `pnpm run build` doesn't compile Wasm. To rebuild a codec, start Docker and run `pnpm --filter @jsquash/<name> run build:codec`. Commit the generated JS and Wasm with the source change.

## Contributing

- Use conventional commits: `fix(oxipng): use one thread when workers can't start`. Add `!` for breaking changes.
- Keep each PR to one topic, and link the issue if there is one.
- Keep issue and PR descriptions short and precise. For a fix, give the problem and steps to reproduce it. For a feature, say what it adds and who needs it. A few sentences or bullets is enough.
- Before you post, reread the description as the maintainer, who has to review it in their own time. Would they see a person's care in it, or unedited AI output? Cut filler, repetition, anything the diff already shows and claims you haven't tested.
- Fill in the `AI used` line of the PR template with the tool or model and what it did.
- Add tests for fixes and features.
- Add user-facing changes to the package's `CHANGELOG.md`, under `Breaking Changes`, `Adds`, `Changes` or `Fixes`. Add to the top version if it isn't on npm yet, otherwise start a new one.
- Write docs in short, plain sentences. Keep READMEs consistent across packages, and update `examples/` when usage changes.

## Releases

The maintainer publishes with `pnpm run release`. Don't publish with npm, because it ignores the `dist` publish directory.
