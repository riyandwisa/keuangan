import { Router } from 'express';
import { asyncRoute, bodyObject, choice, HttpError, integer, text } from '../lib/validation.js';

const booleans = ['sembunyikan_saldo', 'pengingat_aktif', 'ingat_hutang', 'ingat_perawatan', 'ingat_acara'];
const validators = {
  nama_keluarga: (value) => text(value, 'Nama keluarga', 100),
  nama_pengelola: (value) => text(value, 'Nama pengelola', 100),
  tipe_default: (value) => choice(value, 'Tipe transaksi awal', ['pemasukan', 'pengeluaran']),
  hari_pengingat: (value) => integer(value, 'Hari pengingat', 1, 30),
  ...Object.fromEntries(booleans.map((key) => [key, (value) => {
    if (typeof value !== 'boolean') throw new HttpError(400, `${key} harus berupa boolean.`);
    return value;
  }])),
};

async function readSettings(db) {
  const [[row]] = await db.execute('SELECT * FROM pengaturan WHERE id = 1');
  if (!row) throw new HttpError(503, 'Pengaturan belum tersedia. Jalankan inisialisasi database.');
  const { id, ...settings } = row;
  return { ...settings, ...Object.fromEntries(booleans.map((key) => [key, Boolean(row[key])])) };
}

export function pengaturanRouter(db) {
  const router = Router();
  router.get('/', asyncRoute(async (_req, res) => res.json({ data: await readSettings(db) })));
  router.put('/', asyncRoute(async (req, res) => {
    const body = bodyObject(req.body);
    const keys = Object.keys(body);
    if (!keys.length || keys.some((key) => !Object.hasOwn(validators, key))) throw new HttpError(400, 'Kirim hanya kolom pengaturan yang didukung.');
    const values = keys.map((key) => validators[key](body[key]));
    await db.execute(`UPDATE pengaturan SET ${keys.map((key) => `\`${key}\` = ?`).join(', ')} WHERE id = 1`, values);
    res.json({ data: await readSettings(db) });
  }));
  return router;
}
