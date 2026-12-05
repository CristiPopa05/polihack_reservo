import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const children = [];
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) {
    try { process.kill(-child.pid, 'SIGTERM'); } catch { /* Already stopped. */ }
  }
}

for (const script of ['dev', 'dev:mobile']) {
  const child = spawn('npm', ['run', script], { cwd: root, stdio: 'inherit', detached: true });
  children.push(child);
  child.on('error', error => { console.error(`Nu putem porni ${script}: ${error.message}`); stop(1); });
  child.on('exit', code => { if (!stopping) stop(code || 1); });
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
process.on('exit', () => stop());

console.log('\nReservo demo: http://localhost:5173 | API local: http://localhost:8787');
console.log('Pentru telefon, folosește adresa Network sau codul QR afișat de Vite.\n');
