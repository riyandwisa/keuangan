import { Router } from 'express';
import { addDays, asyncRoute, bodyObject, choice, dateOnly, HttpError, integer, numericRow, recordId, text, todayJakarta } from '../lib/validation.js';

export function pengingatRouter(db) {
  const router = Router();
  router.get('/', asyncRoute(async (_req, res) => {
    const [rows] = await db.execute('SELECT * FROM pengingat ORDER BY selesai ASC, tanggal_target ASC, id DESC');
    res.json({ data: rows.map(numericRow) });
  }));
  router.post('/', asyncRoute(async (req, res) => {
    const body = bodyObject(req.body);
    const jenis = choice(body.jenis, 'Jenis', ['perawatan', 'acara']);
    const judul = text(body.judul, 'Judul', 100);
    const catatan = text(body.catatan, 'Catatan', 4000, true);
    const tanggal_terakhir = jenis === 'perawatan' ? dateOnly(body.tanggal_terakhir, 'Tanggal terakhir') : null;
    const interval_hari = jenis === 'perawatan' ? integer(body.interval_hari, 'Interval hari', 1, 36500) : null;
    const tanggal_target = jenis === 'perawatan' ? addDays(tanggal_terakhir, interval_hari) : dateOnly(body.tanggal_target, 'Tanggal target');
    const [result] = await db.execute('INSERT INTO pengingat (jenis, judul, tanggal_terakhir, interval_hari, tanggal_target, catatan) VALUES (?, ?, ?, ?, ?, ?)', [jenis, judul, tanggal_terakhir, interval_hari, tanggal_target, catatan]);
    res.status(201).json({ data: { id: result.insertId, jenis, judul, tanggal_terakhir, interval_hari, tanggal_target, catatan, selesai: false } });
  }));
  router.put('/:id/reset', asyncRoute(async (req, res) => {
    const id = recordId(req.params.id);
    const [[item]] = await db.execute('SELECT jenis, interval_hari FROM pengingat WHERE id = ?', [id]);
    if (!item) throw new HttpError(404, 'Pengingat tidak ditemukan.');
    if (item.jenis !== 'perawatan') throw new HttpError(400, 'Reset hanya berlaku untuk perawatan rutin.');
    const tanggal_terakhir = todayJakarta();
    const tanggal_target = addDays(tanggal_terakhir, item.interval_hari);
    const [result] = await db.execute('UPDATE pengingat SET tanggal_terakhir = ?, tanggal_target = ?, selesai = FALSE WHERE id = ?', [tanggal_terakhir, tanggal_target, id]);
    if (!result.affectedRows) throw new HttpError(404, 'Pengingat tidak ditemukan.');
    res.json({ data: { id, tanggal_terakhir, tanggal_target, selesai: false } });
  }));
  router.patch('/:id/selesai', asyncRoute(async (req, res) => {
    const id = recordId(req.params.id);
    const [[item]] = await db.execute('SELECT jenis FROM pengingat WHERE id = ?', [id]);
    if (!item) throw new HttpError(404, 'Pengingat tidak ditemukan.');
    if (item.jenis !== 'acara') throw new HttpError(400, 'Tandai selesai hanya berlaku untuk acara.');
    const [result] = await db.execute('UPDATE pengingat SET selesai = TRUE WHERE id = ?', [id]);
    if (!result.affectedRows) throw new HttpError(404, 'Pengingat tidak ditemukan.');
    res.json({ data: { id, selesai: true } });
  }));
  router.delete('/:id', asyncRoute(async (req, res) => {
    const [result] = await db.execute('DELETE FROM pengingat WHERE id = ?', [recordId(req.params.id)]);
    if (!result.affectedRows) throw new HttpError(404, 'Pengingat tidak ditemukan.');
    res.status(204).end();
  }));
  return router;
}
