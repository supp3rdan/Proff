import { spawnSync } from 'node:child_process';

const python = process.platform === 'win32' ? 'python' : 'python3';
const resultado = spawnSync(python, [
  '-m', 'unittest', 'discover', '-s', 'test', '-p', 'test_*.py'
], { stdio: 'inherit' });

if (resultado.error) throw resultado.error;
process.exitCode = resultado.status ?? 1;
