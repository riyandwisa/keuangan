import { Router } from 'express';
import { asyncRoute, bodyObject, choice, dateOnly, HttpError, money, monthPeriod, numericRow, recordId, text } from '../lib/validation.js';
import { chartBuckets, chartRange } from '../lib/chart.js';

export function transaksiRouter(db) {
  const router = Router();

  router.get('/grafik', asyncRoute(async (req, res) => {
    const range = chartRange(req.query);
    const [rows] = await db.execute(`SELECT tanggal,
      SUM(CASE WHEN tipe = 'pemasukan' THEN nominal ELSE 0 END) AS pemasukan,
      SUM(CASE WHEN tipe = 'pengeluaran' THEN nominal ELSE 0 END) AS pengeluaran
      FROM transaksi WHERE tanggal >= ? AND tanggal < ? GROUP BY tanggal ORDER BY tanggal ASC`, [range.mulai, range.akhir_eksklusif]);
    const { akhir_eksklusif, ...periode } = range;
    res.json({ data: chartBuckets(rows, range), periode });
  }));

  router.get('/', asyncRoute(async (req, res) => {
    const { bulan, tahun, start, end } = monthPeriod(req.query);
    const [rows] = await db.execute('SELECT * FROM transaksi WHERE tanggal >= ? AND tanggal < ? ORDER BY tanggal DESC, id DESC', [start, end]);
    const [[summary]] = await db.execute(`SELECT
      COALESCE(SUM(CASE WHEN tipe = 'pemasukan' THEN nominal ELSE -nominal END), 0) AS saldo_total,
      COALESCE(SUM(CASE WHEN tipe = 'pemasukan' AND tanggal >= ? AND tanggal < ? THEN nominal ELSE 0 END), 0) AS total_pemasukan,
      COALESCE(SUM(CASE WHEN tipe = 'pengeluaran' AND tanggal >= ? AND tanggal < ? THEN nominal ELSE 0 END), 0) AS total_pengeluaran
      FROM transaksi`, [start, end, start, end]);
    res.json({ data: rows.map(numericRow), periode: { bulan, tahun }, ringkasan: Object.fromEntries(Object.entries(summary).map(([key, value]) => [key, Number(value)])) });
  }));

  router.post('/', asyncRoute(async (req, res) => {
    const body = bodyObject(req.body);
    const tipe = choice(body.tipe, 'Tipe', ['pemasukan', 'pengeluaran']);
    const nominal = money(body.nominal);
    const kategori = text(body.kategori, 'Kategori', 50);
    const tanggal = dateOnly(body.tanggal);
    const catatan = text(body.catatan, 'Catatan', 4000, true);
    const judul = text(body.judul, 'Nama transaksi', 100, true);
    const [result] = await db.execute('INSERT INTO transaksi (tipe, nominal, kategori, tanggal, catatan, judul) VALUES (?, ?, ?, ?, ?, ?)', [tipe, nominal, kategori, tanggal, catatan, judul]);
    res.status(201).json({ data: { id: result.insertId, tipe, nominal: Number(nominal), kategori, tanggal, catatan, judul } });
  }));

  router.delete('/:id', asyncRoute(async (req, res) => {
    const [result] = await db.execute('DELETE FROM transaksi WHERE id = ?', [recordId(req.params.id)]);
    if (!result.affectedRows) throw new HttpError(404, 'Transaksi tidak ditemukan.');
    res.status(204).end();
  }));
  return router;
}
