#!/bin/bash

set -e

# Node.js, Deno and Bun start threads with worker_threads, so they get a copy of the JS that imports threads.node.js
sed "s#'\./snippets/.*/workerHelpers\.js'#'../../threads.node.js'#" pkg-parallel/squoosh_oxipng.js > pkg-parallel/squoosh_oxipng.node.js
grep -q "'../../threads.node.js'" pkg-parallel/squoosh_oxipng.node.js
cat > pkg-parallel/squoosh_oxipng.node.d.ts <<'EOF'
export * from './squoosh_oxipng.js';
export { default } from './squoosh_oxipng.js';
EOF
