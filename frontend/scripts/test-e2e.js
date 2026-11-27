import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const cwd = fileURLToPath(new URL('../', import.meta.url));
const url = 'http://127.0.0.1:5181';
let vite, runner;
try {
  let occupied = false;
  try { await fetch(url, { signal: AbortSignal.timeout(500) }); occupied = true; } catch { /* Port is free. */ }
  if (occupied) throw new Error('Port pengujian 5181 sedang digunakan. Hentikan server pengujian sebelumnya.');
  // Spawn Node directly so Windows can stop the exact Vite child after the tests.
  vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5181', '--strictPort'], {
    cwd, windowsHide: true, stdio: 'inherit', env: { ...process.env, VITE_API_URL: 'http://127.0.0.1:3000/api' },
  });
  let ready = false;
  for (let i = 0; i < 100; i++) {
    if (vite.exitCode !== null) throw new Error('Server pengujian gagal dijalankan.');
    try { if ((await fetch(url, { signal: AbortSignal.timeout(500) })).ok) { ready = true; break; } } catch { /* Wait for Vite. */ }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (!ready) throw new Error('Server pengujian tidak merespons.');
  runner = spawn(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)], { cwd, windowsHide: true, stdio: 'inherit' });
  const [code] = await once(runner, 'exit');
  process.exitCode = code ?? 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (runner && runner.exitCode === null) runner.kill();
  if (vite && vite.exitCode === null) {
    const closed = once(vite, 'exit');
    vite.kill();
    await closed;
  }
}
