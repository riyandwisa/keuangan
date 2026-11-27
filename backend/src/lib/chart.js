import { addDays, choice, dateOnly, todayJakarta } from './validation.js';

export function chartRange(query) {
  const skala = choice(query.skala ?? 'mingguan', 'Skala grafik', ['harian', 'mingguan', 'bulanan']);
  const tanggal = dateOnly(query.tanggal ?? todayJakarta());
  const mulai = skala === 'bulanan' ? `${tanggal.slice(0, 7)}-01` : skala === 'mingguan' ? addDays(tanggal, -6) : tanggal;
  const endOfMonth = new Date(`${tanggal}T00:00:00Z`);
  endOfMonth.setUTCMonth(endOfMonth.getUTCMonth() + 1, 0);
  const sampai = skala === 'bulanan' ? endOfMonth.toISOString().slice(0, 10) : tanggal;
  const akhir_eksklusif = addDays(sampai, 1);
  return { skala, tanggal, mulai, sampai, akhir_eksklusif };
}

export function chartBuckets(rows, range) {
  const byDate = new Map(rows.map((row) => [row.tanggal, row]));
  const data = [];
  for (let date = range.mulai; date <= range.sampai; date = addDays(date, 1)) {
    const row = byDate.get(date);
    data.push({ tanggal: date, pemasukan: Number(row?.pemasukan ?? 0), pengeluaran: Number(row?.pengeluaran ?? 0) });
  }
  return data;
}
