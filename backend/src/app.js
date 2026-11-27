import cors from 'cors';
import express from 'express';
import { config } from './config.js';
import { asyncRoute, HttpError } from './lib/validation.js';
import { transaksiRouter } from './routes/transaksi.js';
import { hutangRouter } from './routes/hutang.js';
import { pengingatRouter } from './routes/pengingat.js';
import { pengaturanRouter } from './routes/pengaturan.js';

export function createApp(db) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin: config.frontendOrigin }));
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', asyncRoute(async (_req, res) => {
    try {
      await db.query('SELECT 1');
      res.json({ status: 'ok', database: 'connected' });
    } catch {
      res.status(503).json({ status: 'error', database: 'disconnected', message: 'MySQL belum dapat diakses. Periksa konfigurasi backend/.env dan layanan MySQL.' });
    }
  }));
  app.use('/api/transaksi', transaksiRouter(db));
  app.use('/api/hutang', hutangRouter(db));
  app.use('/api/pengingat', pengingatRouter(db));
  app.use('/api/pengaturan', pengaturanRouter(db));
  app.use((_req, _res, next) => next(new HttpError(404, 'Endpoint tidak ditemukan.')));
  app.use((error, _req, res, _next) => {
    if (error instanceof HttpError) return res.status(error.status).json({ message: error.message });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON tidak valid.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Data permintaan terlalu besar.' });
    console.error('API error:', error.code ?? error.message);
    if (['ECONNREFUSED', 'ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR', 'ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR', 'POOL_ENQUEUELIMIT'].includes(error.code) || error instanceof AggregateError) {
      return res.status(503).json({ message: 'Database belum siap. Periksa backend/.env dan jalankan npm run db:init di folder backend.' });
    }
    res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
  });
  return app;
}
