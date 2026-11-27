import { useState } from 'react';
import { ArrowRight, Bell, CalendarDays, Check, CircleHelp, Ellipsis, Wallet } from 'lucide-react';
import SettingsDialog from './SettingsDialog.jsx';
import { apiMessage } from '../lib/api.js';

function Toggle({ label, description, checked, onChange, disabled = false }) {
  return <label className={`preference-toggle ${disabled ? 'is-disabled' : ''}`}><span><strong>{label}</strong>{description && <small>{description}</small>}</span><input type="checkbox" role="switch" checked={checked} onChange={(event) => onChange(event.target.checked)} disabled={disabled} /></label>;
}

export default function ProfilePage({ settings, loading, error, onRetry, onSave, onNavigate }) {
  const [panel, setPanel] = useState(null);
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const initials = settings.nama_keluarga.split(/\s+/).map((word) => word[0]).slice(0, 2).join('').toUpperCase();
  function open(value) { setDraft({ ...settings }); setFormError(''); setNotice(''); setPanel(value); }
  function change(key, value) { setDraft((valueBefore) => ({ ...valueBefore, [key]: value })); }
  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setFormError('');
    const keys = panel === 'profile' ? ['nama_keluarga', 'nama_pengelola'] : panel === 'finance' ? ['tipe_default', 'sembunyikan_saldo'] : ['pengingat_aktif', 'ingat_hutang', 'ingat_perawatan', 'ingat_acara', 'hari_pengingat'];
    try { await onSave(Object.fromEntries(keys.map((key) => [key, draft[key]]))); setPanel(null); setNotice('Pengaturan berhasil disimpan.'); }
    catch (failure) { setFormError(apiMessage(failure)); }
    finally { setBusy(false); }
  }
  const unavailable = loading || Boolean(error);
  function navigate(page) { setPanel(null); onNavigate(page); }
  return <main className="page-content inner-page">
    <div className="page-heading"><div><p className="eyebrow">PREFERENSI</p><h1>Profil keluarga</h1><p className="muted heading-subtitle">Kelola pengaturan aplikasi Anda.</p></div></div>
    {loading && <p className="settings-status" role="status">Memuat pengaturan…</p>}
    {error && <div className="form-error" role="alert">{error} <button className="text-button" onClick={onRetry}>Coba lagi</button></div>}
    {notice && <p className="settings-success" role="status"><Check size={16} />{notice}</p>}
    <section className="profile-card"><div className="profile-avatar">{initials}</div><div><strong>{settings.nama_keluarga}</strong><span>{settings.nama_pengelola}</span></div><button className="icon-button" disabled={unavailable} onClick={() => open('profile')} aria-label="Edit profil keluarga"><Ellipsis size={18} /></button></section>
    <div className="list-title"><h2>Pengaturan</h2></div>
    <section className="panel settings-list">
      <button disabled={unavailable} onClick={() => open('finance')}><span className="setting-icon"><Wallet size={18} /></span><span><strong>Preferensi keuangan</strong><small>Mata uang Rupiah (IDR)</small></span><ArrowRight size={17} /></button>
      <button disabled={unavailable} onClick={() => open('notifications')}><span className="setting-icon"><Bell size={18} /></span><span><strong>Notifikasi pengingat</strong><small>{settings.pengingat_aktif ? `Peringatan hingga ${settings.hari_pengingat} hari sebelumnya` : 'Peringatan di aplikasi dinonaktifkan'}</small></span><ArrowRight size={17} /></button>
      <button onClick={() => open('help')}><span className="setting-icon"><CircleHelp size={18} /></span><span><strong>Pusat bantuan</strong><small>Panduan penggunaan aplikasi</small></span><ArrowRight size={17} /></button>
    </section>
    <p className="app-version">Dompet &amp; Pengingat Keluarga <span>Versi 1.0.0</span></p>
    {panel && <SettingsDialog title={{ profile: 'Edit profil keluarga', finance: 'Preferensi keuangan', notifications: 'Notifikasi pengingat', help: 'Pusat bantuan' }[panel]} busy={busy} onClose={() => setPanel(null)}>
      {panel === 'help' ? <div className="help-content">
        <p>Kelola keuangan dan jadwal keluarga dari satu tempat.</p>
        <details open><summary>Bagaimana mencatat transaksi?</summary><p>Tekan tombol +, pilih pemasukan atau pengeluaran, isi nominal, kategori, dan tanggal, lalu simpan. Nominal 10.000 disimpan sebagai angka 10000.</p><button className="text-button" onClick={() => navigate('transactions')}>Buka transaksi <ArrowRight size={14} /></button></details>
        <details><summary>Bagaimana membaca saldo dan laporan?</summary><p>Saldo kas mencakup semua transaksi. Pemasukan dan pengeluaran mengikuti periode yang dipilih. Buka Laporan untuk mengunduh data CSV.</p><button className="text-button" onClick={() => navigate('reports')}>Buka laporan <ArrowRight size={14} /></button></details>
        <details><summary>Bagaimana mencatat hutang?</summary><p>Isi pihak pemberi hutang, nominal, dan jatuh tempo. Tandai lunas setelah dibayar. Pelunasan tidak otomatis membuat transaksi pengeluaran; catat pembayaran secara terpisah.</p><button className="text-button" onClick={() => navigate('debt')}>Buka hutang <ArrowRight size={14} /></button></details>
        <details><summary>Bagaimana mengatur Google Calendar?</summary><p>Tekan ikon kalender pada hutang atau pengingat. Judul, tanggal, dan catatan akan terisi. Pilih akun/kalender, atur notifikasi, lalu tekan Simpan di Google Calendar.</p><p>Perubahan tanggal atau reset perawatan di aplikasi belum memperbarui acara yang sudah tersimpan. Perbarui acara lama atau simpan jadwal baru sesuai kebutuhan.</p><button className="text-button" onClick={() => navigate('reminders')}>Buka pengingat <ArrowRight size={14} /></button></details>
        <details><summary>Mengapa data gagal dimuat?</summary><p>Pastikan backend dan MySQL aktif, lalu muat ulang data. Catatan yang gagal disimpan tetap berada di form sehingga Anda bisa mencoba lagi.</p><button className="text-button" onClick={onRetry}>Muat ulang pengaturan <ArrowRight size={14} /></button></details>
      </div> : <form className="transaction-form" onSubmit={save}>
        <fieldset className="settings-fields" disabled={busy}>
          {panel === 'profile' && <><label className="field"><span>Nama keluarga</span><input data-initial-focus required maxLength={100} value={draft.nama_keluarga} onChange={(event) => change('nama_keluarga', event.target.value)} /></label><label className="field"><span>Nama pengelola</span><input required maxLength={100} value={draft.nama_pengelola} onChange={(event) => change('nama_pengelola', event.target.value)} /></label></>}
          {panel === 'finance' && <><div className="settings-info"><Wallet size={18} /><div><strong>Rupiah Indonesia (IDR)</strong><p>Format angka 10.000. Semua pencatatan menggunakan Rupiah.</p></div></div><label className="field"><span>Tipe transaksi awal</span><select data-initial-focus value={draft.tipe_default} onChange={(event) => change('tipe_default', event.target.value)}><option value="pengeluaran">Pengeluaran</option><option value="pemasukan">Pemasukan</option></select></label><Toggle label="Sembunyikan saldo di beranda" description="Ganti nominal ringkasan dengan tanda titik." checked={draft.sembunyikan_saldo} onChange={(value) => change('sembunyikan_saldo', value)} /></>}
          {panel === 'notifications' && <><div className="settings-info"><Bell size={18} /><div><strong>Peringatan di aplikasi</strong><p>Pengingat tampil saat aplikasi dibuka. Untuk notifikasi di HP saat aplikasi ditutup, simpan jadwal ke Google Calendar dan atur notifikasinya di sana.</p></div></div><Toggle label="Aktifkan peringatan" checked={draft.pengingat_aktif} onChange={(value) => change('pengingat_aktif', value)} /><label className="field"><span>Ingatkan sebelum jatuh tempo</span><select disabled={!draft.pengingat_aktif} value={draft.hari_pengingat} onChange={(event) => change('hari_pengingat', Number(event.target.value))}>{[1, 3, 7, 14, 30].map((value) => <option key={value} value={value}>{value} hari sebelumnya</option>)}</select></label><Toggle disabled={!draft.pengingat_aktif} label="Hutang belum lunas" checked={draft.ingat_hutang} onChange={(value) => change('ingat_hutang', value)} /><Toggle disabled={!draft.pengingat_aktif} label="Perawatan rutin" checked={draft.ingat_perawatan} onChange={(value) => change('ingat_perawatan', value)} /><Toggle disabled={!draft.pengingat_aktif} label="Acara penting" checked={draft.ingat_acara} onChange={(value) => change('ingat_acara', value)} /><button type="button" className="secondary-button" onClick={() => navigate('reminders')}><CalendarDays size={16} />Kelola jadwal pengingat</button></>}
        </fieldset>
        {formError && <p className="form-error" role="alert">{formError}</p>}
        <button className="primary-button submit-button" disabled={busy} type="submit"><Check size={17} />{busy ? 'Menyimpan…' : 'Simpan pengaturan'}</button>
      </form>}
    </SettingsDialog>}
  </main>;
}
