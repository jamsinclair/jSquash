// Type-checks each published declaration file in its own program, as a consumer would.
import { readdirSync, realpathSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const packages = [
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
];
const base = {
  strict: true,
  noEmit: true,
  skipLibCheck: false,
  target: ts.ScriptTarget.ESNext,
  lib: ['lib.esnext.d.ts', 'lib.dom.d.ts'],
  types: [],
};
const modes = {
  bundler: {
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
  },
  nodenext: {
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
  },
};

// Parses TypeScript's own lib files once per mode. Package files stay uncached.
function createHost(options) {
  const host = ts.createCompilerHost(options);
  const libDir = path.dirname(host.getDefaultLibFileName(options));
  const getSourceFile = host.getSourceFile.bind(host);
  const libs = new Map();
  host.getSourceFile = (file, ...args) => {
    if (path.dirname(file) !== libDir) return getSourceFile(file, ...args);
    if (!libs.has(file)) libs.set(file, getSourceFile(file, ...args));
    return libs.get(file);
  };
  return host;
}

let failed = 0;
for (const [mode, modeOptions] of Object.entries(modes)) {
  const options = { ...base, ...modeOptions };
  const host = createHost(options);
  let total = 0;
  for (const name of packages) {
    const root = realpathSync(`node_modules/@jsquash/${name}`);
    const files = readdirSync(root, { recursive: true }).filter(
      (file) => file.endsWith('.d.ts') && !file.includes('node_modules'),
    );
    for (const file of files) {
      total++;
      const program = ts.createProgram([path.join(root, file)], options, host);
      const [error] = ts.getPreEmitDiagnostics(program);
      if (!error) continue;
      failed++;
      const message = ts.flattenDiagnosticMessageText(error.messageText, ' ');
      console.error(`${mode} ${name}/${file}: TS${error.code} ${message}`);
    }
  }
  console.log(`${mode}: checked ${total} files`);
}
if (failed) {
  console.error(`${failed} checks failed`);
  process.exit(1);
}
