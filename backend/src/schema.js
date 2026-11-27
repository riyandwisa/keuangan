import { readFile } from 'node:fs/promises';

export async function initializeDatabase(connection, name) {
  if (!/^[A-Za-z0-9_]{1,64}$/.test(name)) throw new Error('DB_NAME harus berisi 1-64 huruf, angka, atau underscore.');
  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await connection.changeUser({ database: name });
  const schema = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8');
  for (const statement of schema.split(';').map((part) => part.trim()).filter((part) => /^(CREATE TABLE|INSERT IGNORE INTO pengaturan)/i.test(part))) {
    await connection.query(statement);
  }
  const [columns] = await connection.query("SHOW COLUMNS FROM transaksi LIKE 'judul'");
  if (!columns.length) await connection.query('ALTER TABLE transaksi ADD COLUMN judul VARCHAR(100) NULL AFTER catatan');
}
