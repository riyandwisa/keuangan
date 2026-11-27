import mysql from 'mysql2/promise';
import { config } from '../src/config.js';
import { initializeDatabase } from '../src/schema.js';

let connection;
try {
  const name = config.database.database;
  const { database, ...options } = config.database;
  connection = await mysql.createConnection(options);
  await initializeDatabase(connection, name);
  console.log(`Database ${name} siap. Tabel transaksi, hutang, pengingat, dan pengaturan tersedia. Data lama dipertahankan.`);
} catch (error) {
  console.error(`Inisialisasi gagal (${error.code ?? 'CONFIG'}). Periksa layanan MySQL, izin CREATE/ALTER, dan backend/.env.`);
  process.exitCode = 1;
} finally {
  await connection?.end();
}
