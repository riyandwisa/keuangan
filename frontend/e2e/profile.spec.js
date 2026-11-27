import { expect, test } from '@playwright/test';
import { defaultSettings } from '../src/lib/settings.js';

test.beforeEach(async ({ page }) => {
  let settings = { ...defaultSettings };
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const nextDay = new Date(`${today}T00:00:00Z`); nextDay.setUTCDate(nextDay.getUTCDate() + 1);
  await page.route('**/api/**', async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    let body;
    if (path === '/api/pengaturan') {
      if (request.method() === 'PUT') settings = { ...settings, ...request.postDataJSON() };
      body = { data: settings };
    } else if (path === '/api/transaksi/grafik') {
      const date = new URL(request.url()).searchParams.get('tanggal');
      body = { data: [], periode: { mulai: date, sampai: date } };
    } else if (path === '/api/transaksi') body = { data: [], ringkasan: { saldo_total: 50000, total_pemasukan: 60000, total_pengeluaran: 10000 } };
    else if (path === '/api/hutang') body = { data: [] };
    else if (path === '/api/pengingat') body = { data: [{ id: 1, judul: 'Ganti oli uji', jenis: 'perawatan', tanggal_target: nextDay.toISOString().slice(0, 10), selesai: false, catatan: '' }] };
    else return route.abort();
    await route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await page.goto('/');
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Edit profil keluarga' })).toBeEnabled();
});

test('profile edit persists after reload and Escape restores focus', async ({ page }) => {
  const edit = page.getByRole('button', { name: 'Edit profil keluarga' });
  await edit.click();
  await page.getByLabel('Nama keluarga', { exact: true }).fill('Keluarga Saputra');
  await page.getByLabel('Nama pengelola', { exact: true }).fill('Riyan');
  await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
  await expect(page.getByRole('status')).toContainText('berhasil disimpan');
  await expect(page.locator('.profile-card')).toContainText('Riyan');
  await page.reload();
  await page.getByRole('button', { name: 'Profil', exact: true }).click();
  await expect(page.locator('.profile-card')).toContainText('Keluarga Saputra');
  await edit.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(edit).toBeFocused();
});

test('finance preferences hide balance and change the initial transaction type', async ({ page }) => {
  await page.getByRole('button', { name: /Preferensi keuangan/ }).click();
  await page.getByLabel('Tipe transaksi awal').selectOption('pemasukan');
  await page.getByRole('switch', { name: /Sembunyikan saldo/ }).check();
  await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Beranda', exact: true }).click();
  await expect(page.locator('.balance-amount')).toHaveText('••••••');
  await page.getByRole('button', { name: 'Tambah transaksi', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pemasukan', exact: true })).toHaveClass(/selected income/);
  await expect(page.getByRole('combobox', { name: /^Kategori/ })).toHaveValue('Gaji');
});

test('notification preference changes the actual bell list', async ({ page }) => {
  await page.getByRole('button', { name: /Notifikasi pengingat/ }).click();
  await page.getByRole('switch', { name: 'Aktifkan peringatan', exact: true }).uncheck();
  await expect(page.getByLabel('Ingatkan sebelum jatuh tempo')).toBeDisabled();
  await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Beranda', exact: true }).click();
  await page.getByRole('button', { name: 'Notifikasi: 0 pengingat', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Peringatan di aplikasi dinonaktifkan.');
  await page.getByRole('button', { name: /Atur notifikasi di Profil/ }).click();
  await page.getByRole('button', { name: /Notifikasi pengingat/ }).click();
  await page.getByRole('switch', { name: 'Aktifkan peringatan', exact: true }).check();
  await page.getByLabel('Ingatkan sebelum jatuh tempo').selectOption('1');
  await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Beranda', exact: true }).click();
  await page.getByRole('button', { name: 'Notifikasi: 1 pengingat', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Ganti oli uji');
  await page.getByRole('button', { name: /Ganti oli uji/ }).click();
  await expect(page.getByRole('heading', { name: 'Pengingat', exact: true })).toBeVisible();
});

test('help opens guides and navigates to the right module', async ({ page }) => {
  await page.getByRole('button', { name: /Pusat bantuan/ }).click();
  await page.getByText('Bagaimana mengatur Google Calendar?', { exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Simpan di Google Calendar');
  await page.getByRole('button', { name: /Buka pengingat/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Pengingat', exact: true })).toBeVisible();
});

test('failed settings save keeps the draft and shows the server error', async ({ page }) => {
  await page.route('**/api/pengaturan', (route) => route.request().method() === 'PUT'
    ? route.fulfill({ status: 503, json: { message: 'Database sementara tidak tersedia.' }, headers: { 'Access-Control-Allow-Origin': '*' } })
    : route.fallback());
  await page.getByRole('button', { name: 'Edit profil keluarga' }).click();
  await page.getByLabel('Nama keluarga', { exact: true }).fill('Perubahan belum tersimpan');
  await page.getByRole('button', { name: 'Simpan pengaturan' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Database sementara tidak tersedia.');
  await expect(page.getByLabel('Nama keluarga', { exact: true })).toHaveValue('Perubahan belum tersimpan');
  await expect(page.getByRole('button', { name: 'Simpan pengaturan' })).toBeEnabled();
});
