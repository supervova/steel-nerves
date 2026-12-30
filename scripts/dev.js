import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
const packagePath = require.resolve('astro/package.json');
const astro = path.resolve(path.dirname(packagePath), require(packagePath).bin.astro);
const children = [];
let stopping = false;

const stop = (code = 0) => {
  if (stopping) return;
  stopping = true;
  children.forEach((child) => {
    if (child.exitCode === null) child.kill('SIGTERM');
  });
  process.exitCode = code;
};
const start = (args) => {
  const child = spawn(process.execPath, args, {
    stdio: 'inherit',
    env: { ...process.env, ASTRO_DEV_BACKGROUND: '1' },
  });
  children.push(child);
  child.on('error', (error) => {
    console.error(error.message);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping) stop(code ?? 1);
  });
};

process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());

start(['scripts/build-svg-sprite.js', '--watch']);
start(['scripts/optimize-public-images.js', '--watch']);
start([astro, 'dev', ...process.argv.slice(2).filter((arg) => arg !== '--')]);
