#!/bin/bash

set -e

rm -rf pkg pkg-parallel
export CFLAGS="${CFLAGS} -DUNALIGNED_ACCESS_IS_FAST=1"
wasm-pack build -t web
RUSTFLAGS='-C target-feature=+atomics,+bulk-memory,+mutable-globals -C link-arg=--shared-memory -C link-arg=--max-memory=1073741824 -C link-arg=--import-memory -C link-arg=--export=__wasm_init_tls -C link-arg=--export=__tls_size -C link-arg=--export=__tls_align -C link-arg=--export=__tls_base -C link-arg=--export=__heap_base' wasm-pack build -t web -d pkg-parallel . -- -Z build-std=panic_abort,std --features=parallel
rm pkg{,-parallel}/.gitignore

# webpack can't resolve a folder import from an ES module, so use the file name
for file in pkg-parallel/snippets/*/src/workerHelpers.js; do
  sed "s#import('\.\./\.\./\.\.')#import('../../../squoosh_oxipng.js')#" "$file" > "$file.tmp"
  mv "$file.tmp" "$file"
  grep -q "import('../../../squoosh_oxipng.js')" "$file"
done
