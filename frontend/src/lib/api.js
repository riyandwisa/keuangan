import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
  timeout: 10000,
});

export function apiMessage(error) {
  return error.response?.data?.message || (error.code === 'ECONNABORTED'
    ? 'Server terlalu lama merespons. Silakan coba lagi.'
    : 'API belum dapat dihubungi. Pastikan backend berjalan dan MySQL sudah dikonfigurasi.');
}

export const transactionFromApi = (row) => ({
  id: row.id, title: row.judul || row.kategori, type: row.tipe,
  category: row.kategori, date: row.tanggal, amount: Number(row.nominal), note: row.catatan || '',
});
export const debtFromApi = (row) => ({
  id: row.id, name: row.nama_pihak, amount: Number(row.nominal), due: row.jatuh_tempo,
  note: row.catatan || '', paid: row.status === 'lunas',
});
export const reminderFromApi = (row) => ({
  id: row.id, title: row.judul, kind: row.jenis === 'perawatan' ? 'Perawatan' : 'Acara',
  date: row.tanggal_target, last: row.tanggal_terakhir, interval: row.interval_hari,
  note: row.catatan || '', done: row.selesai,
});

export const api = {
  settings: () => client.get('/pengaturan').then(({ data }) => data.data),
  chart: (skala, tanggal) => client.get('/transaksi/grafik', { params: { skala, tanggal } }).then(({ data }) => data),
  saveSettings: (value) => client.put('/pengaturan', value).then(({ data }) => data.data),
  transactions: (period) => client.get('/transaksi', { params: { tahun: Number(period.slice(0, 4)), bulan: Number(period.slice(5, 7)) } }).then(({ data }) => ({ transactions: data.data.map(transactionFromApi), summary: data.ringkasan })),
  debts: () => client.get('/hutang').then(({ data }) => data.data.map(debtFromApi)),
  reminders: () => client.get('/pengingat').then(({ data }) => data.data.map(reminderFromApi)),
  addTransaction: (value) => client.post('/transaksi', { tipe: value.type, nominal: value.amount, judul: value.title, kategori: value.category, tanggal: value.date, catatan: value.note }),
  deleteTransaction: (id) => client.delete(`/transaksi/${id}`),
  addDebt: (value) => client.post('/hutang', { nama_pihak: value.title, nominal: value.amount, jatuh_tempo: value.date, catatan: value.note }),
  payDebt: (id) => client.patch(`/hutang/${id}/lunas`),
  deleteDebt: (id) => client.delete(`/hutang/${id}`),
  addReminder: (value) => client.post('/pengingat', { jenis: value.kind === 'Perawatan' ? 'perawatan' : 'acara', judul: value.title, tanggal_terakhir: value.last, interval_hari: value.interval, tanggal_target: value.date, catatan: value.note }),
  resetReminder: (id) => client.put(`/pengingat/${id}/reset`),
  completeReminder: (id) => client.patch(`/pengingat/${id}/selesai`),
  deleteReminder: (id) => client.delete(`/pengingat/${id}`),
};
