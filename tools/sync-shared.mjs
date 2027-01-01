// Copies files from shared/ into the packages that use them.
//   node tools/sync-shared.mjs          write the copies
//   node tools/sync-shared.mjs --check  fail if a copy is missing or different
import { readFile, writeFile } from 'node:fs/promises';

const targets = {
  'animation.ts': ['gif'],
  'codec.ts': ['avif', 'heic', 'jpeg', 'jxl', 'jxr', 'qoi', 'webp'],
  'features.ts': ['avif', 'jxl', 'oxipng', 'webp'],
  'read-wasm.node.ts': [
    'avif',
    'gif',
    'heic',
    'jpeg',
    'jxl',
    'jxr',
    'oxipng',
    'png',
    'qoi',
    'resize',
    'webp',
  ],
  'rust-codec.ts': ['gif', 'oxipng', 'png', 'resize'],
  'threads.node.ts': ['avif', 'jxl'],
  'wasm.d.ts': [
    'avif',
    'gif',
    'heic',
    'jpeg',
    'jxl',
    'jxr',
    'oxipng',
    'png',
    'qoi',
    'resize',
    'webp',
  ],
};

const root = new URL('../', import.meta.url);
const check = process.argv.includes('--check');
const outdated = [];

for (const [file, packages] of Object.entries(targets)) {
  const source = await readFile(new URL(`shared/${file}`, root), 'utf8');
  const expected = `// Copied from shared/${file}. Edit that file, then run \`pnpm run sync\`.\n${source}`;
  for (const name of packages) {
    const copy = `packages/${name}/${file}`;
    const current = await readFile(new URL(copy, root), 'utf8').catch(
      (error) => {
        if (error.code === 'ENOENT') return undefined;
        throw error;
      },
    );
    if (current === expected) continue;
    outdated.push(copy);
    if (!check) await writeFile(new URL(copy, root), expected);
  }
}

if (outdated.length === 0) {
  console.log('Shared files are up to date');
} else if (check) {
  console.error(`Run \`pnpm run sync\` to update:\n${outdated.join('\n')}`);
  process.exitCode = 1;
} else {
  console.log(`Updated:\n${outdated.join('\n')}`);
}
