import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { addDays, dateOnly, money, monthPeriod, todayJakarta } from '../src/lib/validation.js';

// Contract tests inject a database double; they do not touch the user's MySQL.
async function withApi(queue, run) {
  const calls = [];
  const db = {
    async execute(sql, values) {
      calls.push({ sql, values });
      assert.ok(queue.length, 'Unexpected database query');
      const result = queue.shift();
      if (result instanceof Error) throw result;
      return [result];
    },
    async query() { return [[]]; },
  };
  const server = createApp(db).listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const request = (path, method = 'GET', data) => fetch(`${base}${path}`, {
    method, headers: { 'Content-Type': 'application/json' },
    ...(data !== undefined ? { body: JSON.stringify(data) } : {}),
  });
  request.raw = (path, body) => fetch(`${base}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
  try { await run(request, calls); assert.equal(queue.length, 0, 'Expected database queries were not executed'); }
  finally { await new Promise((resolve) => server.close(resolve)); }
}

test('calendar validation handles leap years, year boundaries, and impossible dates', () => {
  assert.equal(dateOnly('2024-02-29'), '2024-02-29');
  assert.throws(() => dateOnly('2026-02-29'), { status: 400 });
  assert.throws(() => dateOnly('2026-04-31'), { status: 400 });
  assert.equal(addDays('2024-02-28', 2), '2024-03-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.throws(() => addDays('9999-12-31', 1), { status: 400 });
  assert.deepEqual(monthPeriod({ bulan: '12', tahun: '2026' }), { bulan: 12, tahun: 2026, start: '2026-12-01', end: '2027-01-01' });
});

test('nominal preserves decimal input and rejects grouping, zero, negative, and out-of-range values', () => {
  assert.equal(money(10000), '10000');
  assert.equal(money('10000.50'), '10000.50');
  for (const value of ['10.000', '1,000', 0, -10, true, null, 1e14, '1.001']) assert.throws(() => money(value), { status: 400 });
});

test('transaction creation binds numeric 10000 without formatting and returns 201', async () => {
  await withApi([{ insertId: 12 }], async (request, calls) => {
    const response = await request('/api/transaksi', 'POST', { tipe: 'pengeluaran', nominal: 10000, kategori: 'Jajan', tanggal: '2026-11-27', judul: "Kopi ' pagi" });
    assert.equal(response.status, 201);
    const { data } = await response.json();
    assert.equal(data.nominal, 10000);
    assert.equal(data.tanggal, '2026-11-27');
    assert.equal(calls[0].values[1], '10000');
    assert.equal(calls[0].values[5], "Kopi ' pagi");
    assert.ok(!calls[0].sql.includes("Kopi ' pagi"));
  });
});

test('period response returns database totals and date strings unchanged', async () => {
  await withApi([[{ id: 1, nominal: '10000.00', tanggal: '2026-11-27' }], [{ saldo_total: '55000.00', total_pemasukan: '20000.00', total_pengeluaran: '10000.00' }]], async (request, calls) => {
    const response = await request('/api/transaksi?bulan=11&tahun=2026');
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.ringkasan.saldo_total, 55000);
    assert.equal(body.ringkasan.total_pengeluaran, 10000);
    assert.equal(body.data[0].tanggal, '2026-11-27');
    assert.deepEqual(calls[0].values, ['2026-11-01', '2026-12-01']);
    assert.match(calls[0].sql, /ORDER BY tanggal DESC/);
  });
});

test('invalid transaction, month, identifiers, and reminder interval fail before SQL', async () => {
  await withApi([], async (request, calls) => {
    for (const data of [[], { tipe: 'lainnya' }, { tipe: 'pengeluaran', nominal: -5 }]) {
      assert.equal((await request('/api/transaksi', 'POST', data)).status, 400);
    }
    assert.equal((await request('/api/transaksi?bulan=13')).status, 400);
    assert.equal((await request('/api/transaksi/1%20OR%201=1', 'DELETE')).status, 400);
    assert.equal((await request('/api/pengingat', 'POST', { jenis: 'perawatan', judul: 'Servis', tanggal_terakhir: '2026-11-27', interval_hari: 0 })).status, 400);
    assert.equal(calls.length, 0);
  });
});

test('hutang creation, listing summary, and payment return the API contract', async () => {
  await withApi([{ insertId: 3 }, [{ id: 3, nominal: '10000.00', status: 'belum_lunas' }], [{ total_belum_lunas: '10000.00' }], { affectedRows: 1 }], async (request) => {
    assert.equal((await request('/api/hutang', 'POST', { nama_pihak: 'Ibu', nominal: 10000, jatuh_tempo: '2026-12-01' })).status, 201);
    const body = await (await request('/api/hutang')).json();
    assert.equal(body.ringkasan.total_belum_lunas, 10000);
    assert.deepEqual((await (await request('/api/hutang/3/lunas', 'PATCH')).json()).data, { id: 3, status: 'lunas' });
  });
});

test('maintenance creation calculates the next date on the server', async () => {
  await withApi([{ insertId: 4 }], async (request, calls) => {
    const response = await request('/api/pengingat', 'POST', { jenis: 'perawatan', judul: 'Ganti oli', tanggal_terakhir: '2026-12-20', interval_hari: 30, tanggal_target: '1999-01-01' });
    assert.equal(response.status, 201);
    assert.equal((await response.json()).data.tanggal_target, '2027-01-19');
    assert.equal(calls[0].values[4], '2027-01-19');
  });
});

test('maintenance reset uses the Jakarta day and the stored interval', async () => {
  await withApi([[{ jenis: 'perawatan', interval_hari: 90 }], { affectedRows: 1 }], async (request, calls) => {
    const response = await request('/api/pengingat/4/reset', 'PUT');
    assert.equal(response.status, 200);
    const { data } = await response.json();
    assert.equal(data.tanggal_terakhir, todayJakarta());
    assert.equal(data.tanggal_target, addDays(todayJakarta(), 90));
    assert.deepEqual(calls[1].values, [todayJakarta(), addDays(todayJakarta(), 90), 4]);
  });
});

test('event creation, listing, and completion return dates and booleans', async () => {
  await withApi([{ insertId: 8 }, [{ id: 8, selesai: 0, tanggal_target: '2026-12-01' }], [{ jenis: 'acara' }], { affectedRows: 1 }], async (request) => {
    const response = await request('/api/pengingat', 'POST', { jenis: 'acara', judul: 'Pajak', tanggal_target: '2026-12-01' });
    assert.equal(response.status, 201);
    assert.equal((await response.json()).data.interval_hari, null);
    const list = await (await request('/api/pengingat')).json();
    assert.equal(list.data[0].selesai, false);
    assert.equal((await request('/api/pengingat/8/selesai', 'PATCH')).status, 200);
  });
});

test('reset and completion enforce reminder type', async () => {
  await withApi([[{ jenis: 'acara' }], [{ jenis: 'perawatan' }]], async (request) => {
    assert.equal((await request('/api/pengingat/1/reset', 'PUT')).status, 400);
    assert.equal((await request('/api/pengingat/2/selesai', 'PATCH')).status, 400);
  });
});

test('delete endpoints distinguish successful deletion from missing records', async () => {
  await withApi([{ affectedRows: 1 }, { affectedRows: 0 }, { affectedRows: 1 }], async (request) => {
    assert.equal((await request('/api/transaksi/1', 'DELETE')).status, 204);
    assert.equal((await request('/api/hutang/5', 'DELETE')).status, 404);
    assert.equal((await request('/api/pengingat/8', 'DELETE')).status, 204);
  });
});

test('malformed JSON and unknown endpoints return JSON errors', async () => {
  await withApi([], async (request) => {
    const response = await request('/api/tidak-ada');
    assert.equal(response.status, 404);
    assert.equal(typeof (await response.json()).message, 'string');
    const malformed = await request.raw('/api/transaksi', '{"nominal":');
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).message, 'JSON tidak valid.');
    const health = await request('/api/health');
    assert.equal(health.status, 200);
    assert.equal((await health.json()).database, 'connected');
  });
});

test('database failure returns 503 without exposing credentials or SQL details', async () => {
  const error = Object.assign(new Error('Sensitive database information'), { code: 'ER_ACCESS_DENIED_ERROR' });
  await withApi([error], async (request) => {
    const response = await request('/api/hutang');
    assert.equal(response.status, 503);
    assert.doesNotMatch(JSON.stringify(await response.json()), /Sensitive/);
  });
});

test('settings read normalizes flags and a partial update preserves unrelated preferences', async () => {
  const settings = { id: 1, nama_keluarga: 'Keluarga', nama_pengelola: 'Ibu', tipe_default: 'pengeluaran', sembunyikan_saldo: 0, pengingat_aktif: 1, ingat_hutang: 1, ingat_perawatan: 1, ingat_acara: 0, hari_pengingat: 7 };
  await withApi([[settings], { affectedRows: 1 }, [{ ...settings, sembunyikan_saldo: 1 }]], async (request, calls) => {
    const before = await (await request('/api/pengaturan')).json();
    assert.equal(before.data.pengingat_aktif, true);
    assert.equal(before.data.ingat_acara, false);
    assert.equal(before.data.id, undefined);
    const response = await request('/api/pengaturan', 'PUT', { sembunyikan_saldo: true });
    assert.equal(response.status, 200);
    const after = await response.json();
    assert.equal(after.data.sembunyikan_saldo, true);
    assert.equal(after.data.nama_keluarga, 'Keluarga');
    assert.deepEqual(calls[1].values, [true]);
    assert.match(calls[1].sql, /SET `sembunyikan_saldo` = \?/);
  });
});

test('settings reject invalid values and unrecognized column names before accessing SQL', async () => {
  await withApi([], async (request) => {
    for (const body of [{}, { nama_keluarga: ' ' }, { tipe_default: 'lainnya' }, { pengingat_aktif: 'false' }, { hari_pengingat: 0 }, { hari_pengingat: 31 }, { id: 2 }, { constructor: 'bad' }]) {
      assert.equal((await request('/api/pengaturan', 'PUT', body)).status, 400);
    }
  });
});

test('chart endpoint binds a full cross-month week and fills missing days', async () => {
  await withApi([[{ tanggal: '2026-10-31', pemasukan: '10000.00', pengeluaran: '0.00' }]], async (request, calls) => {
    const response = await request('/api/transaksi/grafik?skala=mingguan&tanggal=2026-11-03');
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.deepEqual(calls[0].values, ['2026-10-28', '2026-11-04']);
    assert.match(calls[0].sql, /GROUP BY tanggal/);
    assert.equal(body.data.length, 7);
    assert.equal(body.data[3].pemasukan, 10000);
    assert.equal(body.data[0].pemasukan, 0);
    assert.equal(body.periode.sampai, '2026-11-03');
  });
});
