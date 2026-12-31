// Copied from shared/wasm.d.ts. Edit that file, then run `pnpm run sync`.
declare module '*.wasm' {
  const module: WebAssembly.Module;
  export default module;
}
