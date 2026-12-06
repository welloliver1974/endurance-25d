import { spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tsc = path.join(root, 'node_modules', 'typescript', 'bin', 'tsc');
const outDir = path.join(root, '.tmp-test');

if (!existsSync(tsc)) {
  console.error('TypeScript not installed. Run npm install first.');
  process.exit(1);
}

if (existsSync(outDir)) rmSync(outDir, { recursive: true, force: true });

console.log('› compiling deterministic engine tests…');
const compile = spawnSync(process.execPath, [tsc, '-p', 'tsconfig.tests.json'], {
  cwd: root,
  stdio: 'inherit',
});

if (compile.status !== 0) {
  console.error('✗ test compilation failed');
  process.exit(compile.status ?? 1);
}

console.log('› running simulation tests…\n');
const run = spawnSync(process.execPath, [path.join(outDir, 'tests', 'engine.test.js')], {
  cwd: root,
  stdio: 'inherit',
});

if (run.status !== 0) {
  console.error('\n✗ tests failed');
  process.exit(run.status ?? 1);
}
