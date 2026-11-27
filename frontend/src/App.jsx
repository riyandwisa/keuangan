import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api, apiMessage } from './lib/api.js';
import RecordModal from './components/RecordModal.jsx';
import CashflowChart from './components/CashflowChart.jsx';
import ProfilePage from './components/ProfilePage.jsx';
import SettingsDialog from './components/SettingsDialog.jsx';
import useSettings from './lib/useSettings.js';
import { upcomingAlerts } from './lib/settings.js';
import {
  ArrowDownLeft, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Bell,
  CalendarDays, Check, CheckCircle2, ChevronDown, CircleHelp, Clock3, Download,
  Ellipsis, FileText, Fuel, HandCoins, Home, Landmark, LogOut, Menu, MoreHorizontal,
  Plus, Search, Settings, ShoppingBasket, SlidersHorizontal, Sparkles, TrendingUp,
  Wallet, Wrench, X,
} from 'lucide-react';

const idr = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
const shortDate = (value) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short' }).format(new Date(`${value}T12:00:00`));
const isoToday = () => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const value = (type) => parts.find((part) => part.type === type).value;
  return `${value('year')}-${value('month')}-${value('day')}`;
};
const periodLabel = (period) => new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(new Date(`${period}-01T12:00:00`));
const daysAway = (value) => Math.ceil((new Date(`${value}T12:00:00`) - new Date(`${isoToday()}T12:00:00`)) / 86400000);

function CalendarLink({ title, date, details }) {
  const day = date.replaceAll('-', '');
  const dayAfter = new Date(`${date}T00:00:00Z`);
  dayAfter.setUTCDate(dayAfter.getUTCDate() + 1);
  const url = new URL('https://calendar.google.com/calendar/render');
  url.search = new URLSearchParams({ action: 'TEMPLATE', text: title, dates: `${day}/${dayAfter.toISOString().slice(0, 10).replaceAll('-', '')}`, details: details ?? '' }).toString();
  return <a className="icon-button calendar-button" href={url.toString()} target="_blank" rel="noreferrer" aria-label="Simpan ke Google Calendar"><CalendarDays size={17} /></a>;
}

function PageHeading({ eyebrow, title, subtitle, action }) {
  return <div className="page-heading"><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1>{subtitle && <p className="muted heading-subtitle">{subtitle}</p>}</div>{action}</div>;
}

function BottomNav({ page, setPage, openTransaction }) {
  const items = [
    { id: 'home', label: 'Beranda', Icon: Home },
    { id: 'debt', label: 'Hutang', Icon: HandCoins },
    { id: 'reminders', label: 'Pengingat', Icon: CalendarDays },
    { id: 'profile', label: 'Profil', Icon: Settings },
  ];
  return <nav className="bottom-nav" aria-label="Navigasi utama">{items.slice(0, 2).map(({ id, label, Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => setPage(id)}><Icon size={20} strokeWidth={page === id ? 2.4 : 1.8} /><span>{label}</span></button>)}<button className="nav-add" onClick={openTransaction} aria-label="Tambah transaksi"><Plus size={24} /></button>{items.slice(2).map(({ id, label, Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => setPage(id)}><Icon size={20} strokeWidth={page === id ? 2.4 : 1.8} /><span>{label}</span></button>)}</nav>;
}

function TransactionModal({ onClose, onSave, defaultType = 'pengeluaran' }) {
  const [type, setType] = useState(defaultType);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(defaultType === 'pemasukan' ? 'Gaji' : 'Belanja Dapur');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(isoToday());
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const formattedAmount = amount ? new Intl.NumberFormat('id-ID').format(Number(amount)) : '';
  const categories = type === 'pemasukan' ? ['Gaji', 'Usaha', 'Bonus', 'Lainnya'] : ['Belanja Dapur', 'Tagihan', 'Transportasi', 'Jajan', 'Kesehatan', 'Lainnya'];
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (!title.trim() || Number(amount) <= 0) { setError('Isi nama transaksi dan nominal lebih dari 0.'); return; }
    setBusy(true); setError('');
    try { await onSave({ title: title.trim(), category, date, type, amount: Number(amount), note }); }
    catch (failure) { setError(apiMessage(failure)); }
    finally { setBusy(false); }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => !busy && event.target === event.currentTarget && onClose()}><section className="sheet" role="dialog" aria-modal="true" aria-labelledby="transaction-title"><div className="sheet-handle" /><div className="sheet-header"><div><p className="eyebrow">TRANSAKSI BARU</p><h2 id="transaction-title">Catat transaksi</h2></div><button disabled={busy} className="icon-button" onClick={onClose} aria-label="Tutup"><X size={20} /></button></div><form onSubmit={submit} className="transaction-form"><div className="segmented"><button type="button" className={type === 'pengeluaran' ? 'selected expense' : ''} onClick={() => { setType('pengeluaran'); setCategory('Belanja Dapur'); }}><ArrowUpRight size={17} />Pengeluaran</button><button type="button" className={type === 'pemasukan' ? 'selected income' : ''} onClick={() => { setType('pemasukan'); setCategory('Gaji'); }}><ArrowDownLeft size={17} />Pemasukan</button></div><label className="field amount-field"><span>Nominal uang</span><div><span>Rp</span><input autoFocus inputMode="numeric" type="text" placeholder="0" value={formattedAmount} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 13))} required /></div></label><label className="field"><span>Nama transaksi</span><input maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Belanja mingguan" required /></label><div className="form-row"><label className="field"><span>Kategori</span><select value={category} onChange={(e) => setCategory(e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label className="field"><span>Tanggal</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></label></div><label className="field"><span>Catatan <em>Opsional</em></span><input maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tambahkan keterangan" /></label>{error && <p className="form-error" role="alert">{error}</p>}<button disabled={busy} className="primary-button submit-button" type="submit"><Check size={18} />{busy ? 'Menyimpan…' : 'Simpan transaksi'}</button></form></section></div>;
}

function Dashboard({ transactions, summary, period, setPage, openTransaction, onDelete, settings, alertCount, onNotifications }) {
  const amountLabel = (amount) => settings.sembunyikan_saldo ? '••••••' : idr(amount);
  const income = summary.total_pemasukan;
  const expenses = summary.total_pengeluaran;
  return <><header className="topbar"><div className="brand-mark">K</div><div className="brand-copy"><span>Selamat pagi,</span><strong>{settings.nama_keluarga}</strong></div><button className="icon-button notification-button" onClick={onNotifications} aria-label={`Notifikasi: ${alertCount} pengingat`}><Bell size={19} />{alertCount > 0 && <span className="notification-count">{alertCount > 99 ? '99+' : alertCount}</span>}</button></header><main className="page-content dashboard-content"><section className="balance-card"><div className="balance-orb orb-one"/><div className="balance-orb orb-two"/><div className="balance-top"><span className="balance-label"><Wallet size={15} />Sisa saldo kas</span><span className="month-pill"><CalendarDays size={13} />{periodLabel(period)}</span></div><p className="balance-amount">{amountLabel(summary.saldo_total)}</p><div className="balance-change"><span><TrendingUp size={13} /> Kondisi bulan ini</span><span className="vs-label">Ringkasan keluarga</span></div><div className="balance-divider"/><div className="balance-breakdown"><div><span><ArrowDownRight size={14} /> Pemasukan</span><strong>{amountLabel(income)}</strong></div><div><span><ArrowUpRight size={14} /> Pengeluaran</span><strong>{amountLabel(expenses)}</strong></div></div></section>
    <div className="quick-actions"><button onClick={openTransaction}><span className="quick-icon solid"><Plus size={22} /></span><span>Catat</span></button><button onClick={() => setPage('reports')}><span className="quick-icon"><FileText size={19} /></span><span>Laporan</span></button><button onClick={() => setPage('debt')}><span className="quick-icon"><HandCoins size={19} /></span><span>Hutang</span></button><button onClick={() => setPage('reminders')}><span className="quick-icon"><CalendarDays size={19} /></span><span>Pengingat</span></button></div>
    <CashflowChart period={period} expensesOnly />
    <section className="transactions-section"><div className="section-heading"><div><h2>Transaksi terbaru</h2><p>Aktivitas keuangan keluarga</p></div><button className="text-button" onClick={() => setPage('transactions')}>Lihat semua <ArrowRight size={15} /></button></div><div className="transaction-list">{transactions.length ? transactions.slice(0, 4).map((item) => <TransactionRow key={item.id} item={item} onDelete={onDelete} />) : <EmptyState text="Belum ada transaksi pada periode ini." />}</div></section>
    <section className="tip-card"><div className="tip-icon"><Sparkles size={18} /></div><div><strong>Catat sedikit demi sedikit</strong><p>Kebiasaan mencatat membantu keluarga lebih mudah mengatur pengeluaran.</p></div><button aria-label="Tutup tips"><X size={16} /></button></section>
  </main></>;
}

function TransactionRow({ item, onDelete }) {
  const isIncome = item.type === 'pemasukan';
  const Icon = item.category.includes('Transportasi') ? Fuel : item.category.includes('Belanja') ? ShoppingBasket : isIncome ? Landmark : Wallet;
  return <article className="transaction-row"><div className={`transaction-icon ${isIncome ? 'income-bg' : 'expense-bg'}`}><Icon size={18} /></div><div className="transaction-meta"><strong>{item.title}</strong><span>{item.category}<i />{shortDate(item.date)}</span></div><div className="transaction-value"><strong className={isIncome ? 'positive' : ''}>{isIncome ? '+' : '−'}{idr(item.amount).replace('IDR', 'Rp')}</strong><span>{isIncome ? 'Pemasukan' : 'Pengeluaran'}</span></div>{onDelete && <button className="row-delete" aria-label="Hapus transaksi" onClick={() => onDelete(item.id)}><MoreHorizontal size={17} /></button>}</article>;
}

function TransactionsPage({ transactions, period, openTransaction, onDelete }) {
  const [filter, setFilter] = useState('Semua');
  const visible = transactions.filter((item) => filter === 'Semua' || (filter === 'Pemasukan' ? item.type === 'pemasukan' : item.type === 'pengeluaran'));
  return <main className="page-content inner-page"><PageHeading eyebrow="CATATAN KEUANGAN" title="Transaksi" subtitle="Semua pemasukan dan pengeluaran keluarga." action={<button className="primary-button compact" onClick={openTransaction}><Plus size={17} />Tambah</button>} /><div className="filter-row"><button className="icon-button filter-button"><SlidersHorizontal size={17} /></button>{['Semua', 'Pemasukan', 'Pengeluaran'].map((item) => <button key={item} onClick={() => setFilter(item)} className={`filter-chip ${filter === item ? 'selected' : ''}`}>{item}</button>)}</div><div className="month-heading"><div><strong>{periodLabel(period)}</strong><span>{visible.length} transaksi</span></div><button className="icon-button"><CalendarDays size={17} /></button></div><section className="panel full-list">{visible.length ? visible.map((item) => <TransactionRow key={item.id} item={item} onDelete={onDelete} />) : <EmptyState text="Belum ada transaksi di kategori ini." />}</section></main>;
}

function DebtPage({ debts, onAdd, onPay, onDelete, busy }) {
  const unpaid = debts.filter((debt) => !debt.paid);
  const total = unpaid.reduce((sum, debt) => sum + debt.amount, 0);
  return <main className="page-content inner-page"><PageHeading eyebrow="KEWAJIBAN KELUARGA" title="Catatan hutang" subtitle="Pantau jatuh tempo agar tidak terlewat." action={<button className="primary-button compact" disabled={busy} onClick={onAdd}><Plus size={17} />Tambah</button>} /><section className="debt-summary"><div className="debt-summary-icon"><HandCoins size={20} /></div><div><span>Total belum lunas</span><strong>{idr(total)}</strong></div><span className="debt-count">{unpaid.length} aktif</span></section><div className="list-title"><h2>Perlu dibayar</h2><span>{unpaid.length} catatan</span></div><div className="stack-list">{unpaid.map((debt) => { const left = daysAway(debt.due); const urgent = left <= 3; return <article className={`debt-card ${urgent ? 'urgent' : ''}`} key={debt.id}><div className="debt-card-top"><div className="debt-avatar"><HandCoins size={18} /></div><span className={`status-badge ${urgent ? 'urgent-badge' : ''}`}>{left < 0 ? `Terlambat ${Math.abs(left)} hari` : left === 0 ? 'Jatuh tempo hari ini' : left <= 3 ? `Jatuh tempo ${left} hari lagi` : 'Belum lunas'}</span><button className="row-delete" disabled={busy} onClick={() => onDelete(debt.id)} aria-label="Hapus hutang"><Ellipsis size={19} /></button></div><h3>{debt.name}</h3><strong className="debt-amount">{idr(debt.amount)}</strong><p className="debt-note">{debt.note || 'Tidak ada catatan'} <span>·</span> Jatuh tempo {shortDate(debt.due)}</p><div className="card-actions"><button className="secondary-button" disabled={busy} onClick={() => onPay(debt.id)}><CheckCircle2 size={16} />Tandai lunas</button><CalendarLink title={`Bayar Hutang ke ${debt.name}`} date={debt.due} details={`${debt.note} · ${idr(debt.amount)}`} /></div></article>; })}{!unpaid.length && <EmptyState text="Semua hutang sudah lunas." />}</div>{debts.some((item) => item.paid) && <><div className="list-title settled-title"><h2>Sudah lunas</h2></div><div className="settled-list">{debts.filter((item) => item.paid).map((item) => <div className="settled-row" key={item.id}><CheckCircle2 size={18} /><span>{item.name}</span><strong>{idr(item.amount)}</strong></div>)}</div></>}</main>;
}

function ReminderPage({ reminders, onAdd, onReset, onComplete, onDelete, busy }) {
  const [filter, setFilter] = useState('Semua');
  const shown = reminders.filter((item) => filter === 'Semua' || item.kind === filter);
  return <main className="page-content inner-page"><PageHeading eyebrow="JADWAL KELUARGA" title="Pengingat" subtitle="Jadwal penting, tersimpan di satu tempat." action={<button className="primary-button compact" disabled={busy} onClick={onAdd}><Plus size={17} />Tambah</button>} /><div className="filter-row reminder-filters">{['Semua', 'Perawatan', 'Acara'].map((item) => <button key={item} onClick={() => setFilter(item)} className={`filter-chip ${filter === item ? 'selected' : ''}`}>{item}</button>)}</div><div className="reminder-callout"><div className="callout-icon"><Clock3 size={18} /></div><div><strong>Jangan sampai terlewat</strong><p>Pengingat mendatang akan tetap tersimpan di sini.</p></div></div><div className="stack-list">{shown.map((item) => { const left = daysAway(item.date); const done = item.done; return <article className={`reminder-card ${done ? 'completed' : ''}`} key={item.id}><div className="reminder-date"><strong>{new Date(`${item.date}T12:00:00`).getDate()}</strong><span>{new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(new Date(`${item.date}T12:00:00`))}</span></div><div className="reminder-main"><div className="reminder-card-top"><span className={`kind-pill ${item.kind === 'Perawatan' ? 'maintenance' : 'event'}`}>{item.kind === 'Perawatan' ? <Wrench size={12} /> : <Sparkles size={12} />}{item.kind}</span><button className="row-delete" disabled={busy} onClick={() => onDelete(item.id)} aria-label="Hapus pengingat"><Ellipsis size={18} /></button></div><h3>{item.title}</h3><p>{item.note}</p><div className="reminder-card-bottom"><span className={left <= 3 && !done ? 'soon-text' : ''}>{done ? 'Selesai' : left < 0 ? `Terlewat ${Math.abs(left)} hari` : left === 0 ? 'Hari ini!' : `${left} hari lagi`}</span><div>{item.kind === 'Perawatan' && <button className="text-button reset-button" disabled={busy} onClick={() => onReset(item.id)}>Sudah dilakukan</button>}<CalendarLink title={item.title} date={item.date} details={item.note} />{item.kind === 'Acara' && <button className="done-button" aria-label="Tandai selesai" disabled={busy || done} onClick={() => onComplete(item.id)}><Check size={16} /></button>}</div></div></div></article>; })}{!shown.length && <EmptyState text="Belum ada pengingat dalam kategori ini." />}</div></main>;
}

function ReportsPage({ transactions, period }) {
  const income = transactions.filter((item) => item.type === 'pemasukan').reduce((sum, item) => sum + item.amount, 0);
  const expenses = transactions.filter((item) => item.type === 'pengeluaran').reduce((sum, item) => sum + item.amount, 0);
  const csvCell = (value) => `"${String(value).replaceAll('"', '""')}"`;
  const csv = ['Tanggal,Kategori,Deskripsi,Jenis,Nominal', ...transactions.map((item) => [item.date, item.category, item.title, item.type, item.amount].map(csvCell).join(','))].join('\r\n');
  const href = `data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`;
  return <main className="page-content inner-page"><PageHeading eyebrow="RINGKASAN BULANAN" title="Laporan" subtitle={`${periodLabel(period)} · Ikhtisar arus kas keluarga.`} action={<a className="primary-button compact download-link" href={href} download="laporan-keuangan.csv"><Download size={16} />Ekspor</a>} /><section className="report-hero"><span>Saldo bersih</span><strong>{idr(income - expenses)}</strong><p>Pemasukan dikurangi pengeluaran bulan ini</p></section><div className="report-metrics"><article className="panel"><span className="metric-icon income-bg"><ArrowDownRight size={17} /></span><span>Pemasukan</span><strong>{idr(income)}</strong></article><article className="panel"><span className="metric-icon expense-bg"><ArrowUpRight size={17} /></span><span>Pengeluaran</span><strong>{idr(expenses)}</strong></article></div><CashflowChart period={period} /><section className="panel export-info"><div className="export-icon"><FileText size={19} /></div><div><strong>Unduh arsip transaksi</strong><p>Ekspor data transaksi dalam format CSV untuk Excel atau Google Sheets.</p></div></section></main>;
}

function EmptyState({ text }) { return <div className="empty-state"><span><Search size={19} /></span><p>{text}</p></div>; }

export default function App() {
  const [page, setPage] = useState('home');
  const preferences = useSettings();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [recordMode, setRecordMode] = useState(null);
  const [period, setPeriod] = useState(isoToday().slice(0, 7));
  const [transactions, setTransactions] = useState([]);
  const [summary, setSummary] = useState({ saldo_total: 0, total_pemasukan: 0, total_pengeluaran: 0 });
  const [debts, setDebts] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const requestCounter = useRef(0);
  const mutationBusy = useRef(false);
  const title = useMemo(() => ({ home: 'Beranda', transactions: 'Transaksi', debt: 'Hutang', reminders: 'Pengingat', reports: 'Laporan', profile: 'Profil' }[page]), [page]);

  const loadData = useCallback(async () => {
    const request = ++requestCounter.current;
    setLoading(true); setError('');
    try {
      const [finance, debtData, reminderData] = await Promise.all([api.transactions(period), api.debts(), api.reminders()]);
      if (request !== requestCounter.current) return;
      setTransactions(finance.transactions); setSummary(finance.summary);
      setDebts(debtData); setReminders(reminderData);
    } catch (failure) {
      if (request === requestCounter.current) setError(apiMessage(failure));
    } finally { if (request === requestCounter.current) setLoading(false); }
  }, [period]);

  useEffect(() => {
    loadData();
    return () => { requestCounter.current++; };
  }, [loadData]);

  async function addTransaction(value) {
    await api.addTransaction(value);
    setModalOpen(false); setPage('transactions');
    if (value.date.slice(0, 7) !== period) setPeriod(value.date.slice(0, 7));
    else await loadData();
  }
  async function saveRecord(value) {
    if (recordMode === 'debt') await api.addDebt(value);
    else await api.addReminder(value);
    setRecordMode(null);
    await loadData();
  }
  async function mutate(action) {
    if (mutationBusy.current) return;
    mutationBusy.current = true; setBusy(true); setActionError('');
    try { await action(); await loadData(); }
    catch (failure) { setActionError(apiMessage(failure)); }
    finally { mutationBusy.current = false; setBusy(false); }
  }
  function remove(action) {
    if (window.confirm('Hapus catatan ini? Data yang dihapus tidak dapat dikembalikan.')) mutate(action);
  }
  const alerts = upcomingAlerts(preferences.settings, debts, reminders, isoToday());
  const openTransaction = () => setModalOpen(true);
  return <div className="app-shell"><div className="app-frame">
    <div className="screen-reader-title">{title}</div>
    {['home', 'transactions', 'reports'].includes(page) && <div className="period-filter"><label htmlFor="period">Periode keuangan</label><input id="period" type="month" min="1000-01" max="9998-12" value={period} onChange={(event) => { if (/^\d{4}-\d{2}$/.test(event.target.value)) setPeriod(event.target.value); }} /></div>}
    {loading && <div className="data-notice" role="status">Memuat data keluarga…</div>}
    {error && <div className="data-notice error-notice" role="alert"><span>{error}</span><button onClick={loadData}>Coba lagi</button></div>}
    {actionError && <div className="data-notice error-notice" role="alert">{actionError}</div>}
    {!loading && !error && page === 'home' && <Dashboard transactions={transactions} summary={summary} period={period} setPage={setPage} openTransaction={openTransaction} onDelete={null} settings={preferences.settings} alertCount={alerts.length} onNotifications={() => setNotificationsOpen(true)} />}
    {!loading && !error && page === 'transactions' && <TransactionsPage transactions={transactions} period={period} openTransaction={openTransaction} onDelete={(id) => remove(() => api.deleteTransaction(id))} />}
    {!loading && !error && page === 'debt' && <DebtPage debts={debts} busy={busy} onAdd={() => setRecordMode('debt')} onPay={(id) => mutate(() => api.payDebt(id))} onDelete={(id) => remove(() => api.deleteDebt(id))} />}
    {!loading && !error && page === 'reminders' && <ReminderPage reminders={reminders} busy={busy} onAdd={() => setRecordMode('reminder')} onReset={(id) => mutate(() => api.resetReminder(id))} onComplete={(id) => mutate(() => api.completeReminder(id))} onDelete={(id) => remove(() => api.deleteReminder(id))} />}
    {!loading && !error && page === 'reports' && <ReportsPage transactions={transactions} period={period} />}
    {page === 'profile' && <ProfilePage settings={preferences.settings} loading={preferences.loading} error={preferences.error} onRetry={preferences.reload} onSave={preferences.save} onNavigate={setPage} />}
    <BottomNav page={page} setPage={setPage} openTransaction={openTransaction} />
    {modalOpen && <TransactionModal defaultType={preferences.settings.tipe_default} onClose={() => setModalOpen(false)} onSave={addTransaction} />}
    {notificationsOpen && <SettingsDialog title="Pengingat keluarga" onClose={() => setNotificationsOpen(false)}>
      {alerts.length ? <ul className="settings-alert-list">{alerts.map((item) => <li key={item.key}><button onClick={() => { setNotificationsOpen(false); setPage(item.page); }}><Bell size={18} /><span><strong>{item.title}</strong><small>{item.label} · {item.days < 0 ? `Terlewat ${Math.abs(item.days)} hari` : item.days === 0 ? 'Hari ini' : `${item.days} hari lagi`}</small></span><ArrowRight size={16} /></button></li>)}</ul> : <p className="settings-alert-empty">{preferences.settings.pengingat_aktif ? 'Tidak ada jadwal yang mendekati jatuh tempo sesuai pengaturan Anda.' : 'Peringatan di aplikasi dinonaktifkan.'}</p>}
      <button className="text-button" onClick={() => { setNotificationsOpen(false); setPage('profile'); }}>Atur notifikasi di Profil <ArrowRight size={14} /></button>
    </SettingsDialog>}
    {recordMode && <RecordModal mode={recordMode} today={isoToday()} onClose={() => setRecordMode(null)} onSave={saveRecord} />}
  </div></div>;
}
