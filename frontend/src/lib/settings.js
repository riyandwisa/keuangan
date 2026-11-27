export const defaultSettings = {
  nama_keluarga: 'Keuangan Keluarga', nama_pengelola: 'Pengelola keuangan',
  tipe_default: 'pengeluaran', sembunyikan_saldo: false, pengingat_aktif: true,
  ingat_hutang: true, ingat_perawatan: true, ingat_acara: true, hari_pengingat: 7,
};

export function upcomingAlerts(settings, debts, reminders, today) {
  if (!settings.pengingat_aktif) return [];
  const days = (date) => Math.round((Date.parse(`${date}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000);
  const debtAlerts = settings.ingat_hutang ? debts.filter((item) => !item.paid).map((item) => ({ key: `debt-${item.id}`, title: item.name, date: item.due, page: 'debt', label: 'Hutang' })) : [];
  const reminderAlerts = reminders.filter((item) => !item.done && (item.kind === 'Perawatan' ? settings.ingat_perawatan : settings.ingat_acara)).map((item) => ({ key: `reminder-${item.id}`, title: item.title, date: item.date, page: 'reminders', label: item.kind }));
  return [...debtAlerts, ...reminderAlerts].filter((item) => days(item.date) <= settings.hari_pengingat).sort((a, b) => a.date.localeCompare(b.date)).map((item) => ({ ...item, days: days(item.date) }));
}
