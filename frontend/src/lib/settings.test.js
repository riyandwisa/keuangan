import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultSettings, upcomingAlerts } from './settings.js';

const debts = [
  { id: 1, name: 'Terlambat', paid: false, due: '2026-11-20' },
  { id: 2, name: 'Lunas', paid: true, due: '2026-11-27' },
  { id: 3, name: 'Jauh', paid: false, due: '2026-12-10' },
];
const reminders = [
  { id: 1, title: 'Oli', kind: 'Perawatan', done: false, date: '2026-11-28' },
  { id: 2, title: 'Pajak', kind: 'Acara', done: false, date: '2026-11-30' },
  { id: 3, title: 'Selesai', kind: 'Acara', done: true, date: '2026-11-27' },
];
test('alerts include overdue and upcoming records, excluding paid and completed ones', () => {
  const result = upcomingAlerts({ ...defaultSettings, hari_pengingat: 3 }, debts, reminders, '2026-11-27');
  assert.deepEqual(result.map((item) => [item.key, item.days]), [['debt-1', -7], ['reminder-1', 1], ['reminder-2', 3]]);
});
test('notification toggles and lead time change the actual alert list', () => {
  assert.deepEqual(upcomingAlerts({ ...defaultSettings, pengingat_aktif: false }, debts, reminders, '2026-11-27'), []);
  const result = upcomingAlerts({ ...defaultSettings, ingat_hutang: false, ingat_acara: false, hari_pengingat: 1 }, debts, reminders, '2026-11-27');
  assert.deepEqual(result.map((item) => item.title), ['Oli']);
  assert.deepEqual(upcomingAlerts({ ...defaultSettings, ingat_hutang: false, ingat_perawatan: false, ingat_acara: false }, debts, reminders, '2026-11-27'), []);
});
