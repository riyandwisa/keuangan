export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function bodyObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new HttpError(400, 'Body harus berupa objek JSON.');
  return value;
}

export function text(value, field, max, optional = false) {
  if (optional && (value === undefined || value === null || (typeof value === 'string' && !value.trim()))) return null;
  if (typeof value !== 'string' || !value.trim() || [...value.trim()].length > max) throw new HttpError(400, `${field} wajib diisi, maksimal ${max} karakter.`);
  return value.trim();
}

export function choice(value, field, allowed) {
  if (!allowed.includes(value)) throw new HttpError(400, `${field} harus salah satu dari: ${allowed.join(', ')}.`);
  return value;
}

export function integer(value, field, min, max) {
  if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value))) throw new HttpError(400, `${field} harus berupa bilangan bulat.`);
  const result = Number(value);
  if (!Number.isSafeInteger(result) || result < min || result > max) throw new HttpError(400, `${field} harus antara ${min} dan ${max}.`);
  return result;
}

export const recordId = (value) => integer(value, 'ID', 1, 2147483647);

export function money(value) {
  if (!['string', 'number'].includes(typeof value) || !/^\d{1,13}(\.\d{1,2})?$/.test(String(value)) || Number(value) <= 0) {
    throw new HttpError(400, 'Nominal harus lebih dari 0, maksimal 13 digit dan 2 desimal, tanpa pemisah ribuan.');
  }
  // A decimal string preserves the value when mysql2 binds it to DECIMAL.
  return String(value);
}

export function dateOnly(value, field = 'Tanggal') {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < '1000-01-01' || value > '9999-12-31') throw new HttpError(400, `${field} harus berupa tanggal valid dengan format YYYY-MM-DD.`);
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) throw new HttpError(400, `${field} tidak valid.`);
  return value;
}

export function addDays(value, days) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return dateOnly(date.toISOString().slice(0, 10), 'Tanggal target');
}

export function todayJakarta() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (type) => parts.find((part) => part.type === type).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function monthPeriod(query) {
  const today = todayJakarta();
  const bulan = integer(query.bulan ?? today.slice(5, 7), 'Bulan', 1, 12);
  const tahun = integer(query.tahun ?? today.slice(0, 4), 'Tahun', 1000, 9998);
  const start = `${tahun}-${String(bulan).padStart(2, '0')}-01`;
  const end = bulan === 12 ? `${tahun + 1}-01-01` : `${tahun}-${String(bulan + 1).padStart(2, '0')}-01`;
  return { bulan, tahun, start, end };
}

export const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);

export function numericRow(row) {
  return { ...row, ...(row.nominal !== undefined ? { nominal: Number(row.nominal) } : {}), ...(row.selesai !== undefined ? { selesai: Boolean(row.selesai) } : {}) };
}
