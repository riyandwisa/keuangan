import { Router } from 'express';
import { asyncRoute, bodyObject, dateOnly, HttpError, money, numericRow, recordId, text } from '../lib/validation.js';

export function hutangRouter(db) {
  const router = Router();
  router.get('/', asyncRoute(async (_req, res) => {
    const [rows] = await db.execute("SELECT * FROM hutang ORDER BY (status = 'lunas'), jatuh_tempo ASC, id DESC");
    const [[summary]] = await db.execute("SELECT COALESCE(SUM(nominal), 0) AS total_belum_lunas FROM hutang WHERE status = 'belum_lunas'");
    res.json({ data: rows.map(numericRow), ringkasan: { total_belum_lunas: Number(summary.total_belum_lunas) } });
  }));
  router.post('/', asyncRoute(async (req, res) => {
    const body = bodyObject(req.body);
    const nama_pihak = text(body.nama_pihak, 'Nama pihak', 100);
    const nominal = money(body.nominal);
    const jatuh_tempo = dateOnly(body.jatuh_tempo, 'Jatuh tempo');
    const catatan = text(body.catatan, 'Catatan', 4000, true);
    const [result] = await db.execute('INSERT INTO hutang (nama_pihak, nominal, jatuh_tempo, catatan) VALUES (?, ?, ?, ?)', [nama_pihak, nominal, jatuh_tempo, catatan]);
    res.status(201).json({ data: { id: result.insertId, nama_pihak, nominal: Number(nominal), jatuh_tempo, catatan, status: 'belum_lunas' } });
  }));
  router.patch('/:id/lunas', asyncRoute(async (req, res) => {
    const id = recordId(req.params.id);
    const [result] = await db.execute("UPDATE hutang SET status = 'lunas' WHERE id = ?", [id]);
    if (!result.affectedRows) throw new HttpError(404, 'Hutang tidak ditemukan.');
    res.json({ data: { id, status: 'lunas' } });
  }));
  router.delete('/:id', asyncRoute(async (req, res) => {
    const [result] = await db.execute('DELETE FROM hutang WHERE id = ?', [recordId(req.params.id)]);
    if (!result.affectedRows) throw new HttpError(404, 'Hutang tidak ditemukan.');
    res.status(204).end();
  }));
  return router;
}
