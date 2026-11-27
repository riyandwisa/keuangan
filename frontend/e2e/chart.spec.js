import { expect, test } from '@playwright/test';
import { defaultSettings } from '../src/lib/settings.js';
import { chartBuckets, chartRange } from '../../backend/src/lib/chart.js';

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-27T03:00:00Z') });
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    let body;
    if (url.pathname === '/api/pengaturan') body = { data: defaultSettings };
    else if (url.pathname === '/api/transaksi/grafik') {
      const range = chartRange(Object.fromEntries(url.searchParams));
      body = { data: chartBuckets([
        { tanggal: '2026-10-31', pemasukan: 5000, pengeluaran: 0 },
        { tanggal: '2026-11-20', pemasukan: 50000, pengeluaran: 0 },
        { tanggal: '2026-11-27', pemasukan: 100000, pengeluaran: 10000 },
      ], range), periode: range };
    } else if (url.pathname === '/api/transaksi') body = { data: [], ringkasan: { saldo_total: 145000, total_pemasukan: 150000, total_pengeluaran: 10000 } };
    else if (url.pathname === '/api/hutang' || url.pathname === '/api/pengingat') body = { data: [] };
    else return route.abort();
    await route.fulfill({ json: body, headers: { 'Access-Control-Allow-Origin': '*' } });
  });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Laporan', exact: true })).toBeVisible();
});

test('report chart filters daily, weekly, and monthly totals and supports cross-month weeks', async ({ page }) => {
  await page.getByRole('button', { name: 'Laporan', exact: true }).click();
  const chart = page.locator('.cashflow-chart');
  const scale = chart.getByRole('combobox', { name: 'Rentang grafik' });
  await expect(chart.locator('.cashflow-column')).toHaveCount(7);
  await expect(chart.locator('.report-legend')).toContainText('100.000');
  await scale.selectOption('harian');
  await expect(chart.locator('.cashflow-column')).toHaveCount(1);
  await expect(chart.getByRole('heading')).toHaveText('Arus kas harian');
  await chart.getByLabel('Tanggal grafik', { exact: true }).fill('2026-11-26');
  await expect(chart.locator('.chart-empty')).toBeVisible();
  await scale.selectOption('bulanan');
  await expect(chart.locator('.cashflow-column')).toHaveCount(30);
  await expect(chart.locator('.report-legend')).toContainText('150.000');
  await expect(chart.locator('.report-legend')).toContainText('10.000');
  await scale.selectOption('mingguan');
  await chart.getByLabel('Tanggal akhir grafik').fill('2026-11-03');
  await expect(chart.locator('.cashflow-column')).toHaveCount(7);
  await expect(chart.locator('.chart-range-label')).toHaveText('28 Okt 2026 – 3 Nov 2026');
  await expect(chart.locator('.report-legend')).toContainText('5.000');
});

test('changing the selected month updates the monthly chart, including leap years', async ({ page }) => {
  await page.getByRole('button', { name: 'Laporan', exact: true }).click();
  await page.getByRole('combobox', { name: 'Rentang grafik' }).selectOption('bulanan');
  await expect(page.locator('.cashflow-column')).toHaveCount(30);
  await page.getByLabel('Periode keuangan').fill('2024-02');
  // Period changes reload the screen; choose monthly on the new chart instance.
  await page.getByRole('combobox', { name: 'Rentang grafik' }).selectOption('bulanan');
  await expect(page.locator('.cashflow-column')).toHaveCount(29);
  await expect(page.locator('.chart-range-label')).toHaveText('1 Feb 2024 – 29 Feb 2024');
});

test('dashboard chart uses the same filters and retries failed chart requests', async ({ page }) => {
  const chart = page.locator('.cashflow-chart');
  await chart.getByRole('combobox', { name: 'Rentang grafik' }).selectOption('bulanan');
  await expect(chart.locator('.cashflow-column')).toHaveCount(30);
  await page.route('**/api/transaksi/grafik?**', async (route) => {
    await route.fulfill({ status: 503, json: { message: 'Grafik sementara tidak tersedia.' }, headers: { 'Access-Control-Allow-Origin': '*' } });
    await page.unroute('**/api/transaksi/grafik?**');
  }, { times: 1 });
  await chart.getByRole('combobox', { name: 'Rentang grafik' }).selectOption('harian');
  await expect(chart.getByRole('alert')).toContainText('Grafik sementara tidak tersedia.');
  await chart.getByRole('button', { name: 'Coba lagi' }).click();
  await expect(chart.locator('.cashflow-column')).toHaveCount(1);
  await expect(chart.locator('.report-legend')).toContainText('10.000');
});
