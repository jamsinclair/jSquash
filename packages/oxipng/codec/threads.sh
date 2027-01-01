#!/bin/bash

set -e

# Start threads with our own files instead of the ones from wasm-bindgen-rayon.
# Those point a worker at its own file, which some bundlers can't build.
js=pkg-parallel/squoosh_oxipng.js
sed "s#'\./snippets/.*/workerHelpers\.js'#'../../threads.js'#" "$js" > "$js.tmp"
mv "$js.tmp" "$js"
grep -q "'../../threads.js'" "$js"
rm -r pkg-parallel/snippets

# Node.js, Deno and Bun start threads with worker_threads, so they get a copy of the JS that imports threads.node.js
sed "s#'../../threads\.js'#'../../threads.node.js'#" "$js" > pkg-parallel/squoosh_oxipng.node.js
grep -q "'../../threads.node.js'" pkg-parallel/squoosh_oxipng.node.js
cat > pkg-parallel/squoosh_oxipng.node.d.ts <<'EOF'
export * from './squoosh_oxipng.js';
export { default } from './squoosh_oxipng.js';
EOF
