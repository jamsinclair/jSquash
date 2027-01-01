// Updates the copies of shared/ files in packages/. A copy has the same name and
// starts with "// Copied from shared/". To add one, create a file with that line
// and run this script.
//   node tools/sync-shared.mjs          update the copies
//   node tools/sync-shared.mjs --check  fail if a copy is different
import { readdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const check = process.argv.includes('--check');
const outdated = [];

const packages = await readdir(new URL('packages/', root));
for (const file of await readdir(new URL('shared/', root))) {
  const source = await readFile(new URL(`shared/${file}`, root), 'utf8');
  const expected = `// Copied from shared/${file}. Edit that file, then run \`pnpm run sync\`.\n${source}`;
  for (const name of packages) {
    const copy = `packages/${name}/${file}`;
    const current = await readFile(new URL(copy, root), 'utf8').catch(
      (error) => {
        if (['ENOENT', 'ENOTDIR'].includes(error.code)) return undefined;
        throw error;
      },
    );
    if (!current?.startsWith('// Copied from shared/')) continue;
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
