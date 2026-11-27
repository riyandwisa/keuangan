import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import mysql from 'mysql2/promise';
import { config } from '../src/config.js';
import { createApp } from '../src/app.js';
import { initializeDatabase } from '../src/schema.js';
import { addDays, todayJakarta } from '../src/lib/validation.js';

const name = `dompet_verify_${randomBytes(8).toString('hex')}`;
let admin, pool, server, created = false;
try {
  const { database, ...options } = config.database;
  admin = await mysql.createConnection(options);
  // A unique name and plain CREATE prevent this script from reusing an existing database.
  await admin.query(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  created = true;
  await initializeDatabase(admin, name);
  pool = mysql.createPool({ ...options, database: name, connectionLimit: 2 });
  server = createApp(pool).listen(0, '127.0.0.1');
  await once(server, 'listening');
  async function request(path, method = 'GET', body, status = 200) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method, headers: { 'Content-Type': 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    assert.equal(response.status, status, `${method} ${path}: ${await response.clone().text()}`);
    return status === 204 ? null : response.json();
  }
  await request('/health');
  const originalSettings = (await request('/pengaturan')).data;
  assert.equal(originalSettings.tipe_default, 'pengeluaran');
  const savedSettings = (await request('/pengaturan', 'PUT', { nama_keluarga: 'Keluarga Uji', nama_pengelola: 'Ibu', tipe_default: 'pemasukan', sembunyikan_saldo: true, hari_pengingat: 3, ingat_acara: false })).data;
  assert.equal(savedSettings.sembunyikan_saldo, true);
  assert.equal(savedSettings.pengingat_aktif, true);
  assert.equal((await request('/pengaturan')).data.nama_keluarga, 'Keluarga Uji');
  await initializeDatabase(admin, name);
  assert.equal((await request('/pengaturan')).data.hari_pengingat, 3);
  assert.equal((await request('/pengaturan')).data.nama_keluarga, 'Keluarga Uji');
  const previous = await request('/transaksi', 'POST', { tipe: 'pemasukan', nominal: 50000, kategori: 'Gaji', tanggal: '2026-10-31' }, 201);
  const current = await request('/transaksi', 'POST', { tipe: 'pengeluaran', nominal: 10000, kategori: 'Jajan', tanggal: '2026-11-27', judul: 'Kopi, roti', catatan: "Catatan ' aman" }, 201);
  let finance = await request('/transaksi?bulan=11&tahun=2026');
  assert.equal(finance.data.length, 1);
  assert.equal(finance.data[0].tanggal, '2026-11-27');
  assert.equal(finance.data[0].nominal, 10000);
  assert.equal(finance.ringkasan.saldo_total, 40000);
  assert.equal(finance.ringkasan.total_pemasukan, 0);
  assert.equal(finance.ringkasan.total_pengeluaran, 10000);
  const [[stored]] = await admin.execute('SELECT nominal, tanggal, judul FROM transaksi WHERE id = ?', [current.data.id]);
  assert.equal(stored.nominal, '10000.00');
  assert.equal(stored.tanggal, '2026-11-27');
  assert.equal(stored.judul, 'Kopi, roti');
  const chartWeek = await request('/transaksi/grafik?skala=mingguan&tanggal=2026-11-03');
  assert.equal(chartWeek.data.length, 7);
  assert.equal(chartWeek.data.find((item) => item.tanggal === '2026-10-31').pemasukan, 50000);
  const chartDay = await request('/transaksi/grafik?skala=harian&tanggal=2026-11-27');
  assert.equal(chartDay.data.length, 1);
  assert.equal(chartDay.data[0].pengeluaran, 10000);
  const chartMonth = await request('/transaksi/grafik?skala=bulanan&tanggal=2026-11-03');
  assert.equal(chartMonth.data.length, 30);
  assert.equal(chartMonth.data.reduce((sum, item) => sum + item.pengeluaran, 0), 10000);

  // Simulate an existing PRD installation; rerunning init must preserve its data.
  await admin.query('ALTER TABLE transaksi DROP COLUMN judul');
  await initializeDatabase(admin, name);
  finance = await request('/transaksi?bulan=11&tahun=2026');
  assert.equal(finance.data[0].nominal, 10000);
  assert.equal(finance.data[0].judul, null);

  const debt = await request('/hutang', 'POST', { nama_pihak: 'Ibu', nominal: 75000, jatuh_tempo: '2026-12-01' }, 201);
  assert.equal((await request('/hutang')).ringkasan.total_belum_lunas, 75000);
  await request(`/hutang/${debt.data.id}/lunas`, 'PATCH');
  await request(`/hutang/${debt.data.id}/lunas`, 'PATCH');
  assert.equal((await request('/hutang')).ringkasan.total_belum_lunas, 0);
  const maintenance = await request('/pengingat', 'POST', { jenis: 'perawatan', judul: 'Servis', tanggal_terakhir: '2026-12-20', interval_hari: 30 }, 201);
  assert.equal(maintenance.data.tanggal_target, '2027-01-19');
  const reset = await request(`/pengingat/${maintenance.data.id}/reset`, 'PUT');
  assert.equal(reset.data.tanggal_terakhir, todayJakarta());
  assert.equal(reset.data.tanggal_target, addDays(todayJakarta(), 30));
  await request(`/pengingat/${maintenance.data.id}/selesai`, 'PATCH', undefined, 400);
  const event = await request('/pengingat', 'POST', { jenis: 'acara', judul: 'Pajak', tanggal_target: '2026-12-01' }, 201);
  await request(`/pengingat/${event.data.id}/selesai`, 'PATCH');
  const reminders = await request('/pengingat');
  assert.equal(reminders.data.find((item) => item.id === event.data.id).selesai, true);
  await request(`/pengingat/${event.data.id}/reset`, 'PUT', undefined, 400);

  for (const [path, id] of [['transaksi', previous.data.id], ['transaksi', current.data.id], ['hutang', debt.data.id], ['pengingat', maintenance.data.id], ['pengingat', event.data.id]]) {
    await request(`/${path}/${id}`, 'DELETE', undefined, 204);
    await request(`/${path}/${id}`, 'DELETE', undefined, 404);
  }
  assert.equal((await request('/transaksi?bulan=11&tahun=2026')).ringkasan.saldo_total, 0);
  console.log('MySQL integration OK: pengaturan persisten, schema/migration, nominal 10000, periode/saldo, hutang, jadwal, reset, selesai, dan hapus.');
} catch (error) {
  console.error(`MySQL integration gagal: ${error.code ?? error.message}`);
  process.exitCode = 1;
} finally {
  if (server) await new Promise((resolve) => server.close(resolve));
  await pool?.end();
  try {
    if (created && /^dompet_verify_[0-9a-f]{16}$/.test(name)) await admin.query(`DROP DATABASE \`${name}\``);
  } finally { await admin?.end(); }
  if (created) console.log('Database sementara dibersihkan.');
}
