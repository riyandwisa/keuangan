import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chartBuckets, chartRange } from '../src/lib/chart.js';

test('daily range includes only the chosen date', () => {
  assert.deepEqual(chartRange({ skala: 'harian', tanggal: '2026-11-27' }), { skala: 'harian', tanggal: '2026-11-27', mulai: '2026-11-27', sampai: '2026-11-27', akhir_eksklusif: '2026-11-28' });
});
test('weekly range covers seven calendar days across month and year boundaries', () => {
  assert.equal(chartRange({ skala: 'mingguan', tanggal: '2026-11-03' }).mulai, '2026-10-28');
  assert.equal(chartRange({ skala: 'mingguan', tanggal: '2027-01-02' }).mulai, '2026-12-27');
  assert.equal(chartBuckets([], chartRange({ skala: 'mingguan', tanggal: '2026-11-03' })).length, 7);
});
test('monthly range includes the entire calendar month, including leap days', () => {
  const range = chartRange({ skala: 'bulanan', tanggal: '2024-02-15' });
  assert.equal(range.mulai, '2024-02-01');
  assert.equal(range.sampai, '2024-02-29');
  assert.equal(range.akhir_eksklusif, '2024-03-01');
  assert.equal(chartBuckets([], range).length, 29);
  assert.equal(chartRange({ skala: 'bulanan', tanggal: '2026-12-31' }).akhir_eksklusif, '2027-01-01');
});
test('buckets fill absent days with zero and normalize SQL decimal strings', () => {
  const range = chartRange({ skala: 'mingguan', tanggal: '2026-11-03' });
  const values = chartBuckets([{ tanggal: '2026-10-31', pemasukan: '10000.00', pengeluaran: '5000.50' }], range);
  assert.deepEqual(values[0], { tanggal: '2026-10-28', pemasukan: 0, pengeluaran: 0 });
  assert.deepEqual(values[3], { tanggal: '2026-10-31', pemasukan: 10000, pengeluaran: 5000.5 });
  assert.equal(values.reduce((sum, item) => sum + item.pengeluaran, 0), 5000.5);
});
test('invalid scale and impossible dates are rejected', () => {
  assert.throws(() => chartRange({ skala: 'tahunan' }), { status: 400 });
  assert.throws(() => chartRange({ skala: 'harian', tanggal: '2026-02-30' }), { status: 400 });
});
