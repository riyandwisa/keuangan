import { createApp } from './app.js';
import { config } from './config.js';
import { pool } from './db.js';

const server = createApp(pool).listen(config.port, config.host, async () => {
  console.log(`API berjalan di http://${config.host}:${config.port}`);
  try {
    await pool.query('SELECT 1');
    console.log('Koneksi MySQL siap.');
  } catch (error) {
    console.error(`MySQL belum terhubung (${error.code ?? 'CONNECTION_ERROR'}). Periksa backend/.env, lalu mulai ulang backend.`);
  }
});

server.on('error', async (error) => {
  console.error(`Server gagal dijalankan: ${error.code ?? error.message}`);
  await pool.end();
  process.exitCode = 1;
});

let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  const timeout = setTimeout(() => process.exit(1), 10000);
  timeout.unref();
  server.close(async () => {
    await pool.end();
    clearTimeout(timeout);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
