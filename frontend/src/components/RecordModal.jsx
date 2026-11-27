import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { apiMessage } from '../lib/api.js';

export default function RecordModal({ mode, onClose, onSave, today }) {
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [kind, setKind] = useState('Perawatan');
  const [date, setDate] = useState(today);
  const [last, setLast] = useState(today);
  const [interval, setInterval] = useState(90);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    if (mode === 'debt' && Number(amount) <= 0) { setError('Nominal harus lebih dari 0.'); return; }
    setBusy(true); setError('');
    try { await onSave({ title, amount: Number(amount), kind, date, last, interval: Number(interval), note }); }
    catch (failure) { setError(apiMessage(failure)); }
    finally { setBusy(false); }
  }
  return <div className="modal-backdrop"><section className="sheet" role="dialog" aria-modal="true" aria-labelledby="record-title">
    <div className="sheet-handle" />
    <div className="sheet-header"><div><p className="eyebrow">CATATAN KELUARGA</p><h2 id="record-title">{mode === 'debt' ? 'Catat hutang' : 'Tambah pengingat'}</h2></div><button disabled={busy} className="icon-button" onClick={onClose} aria-label="Tutup"><X size={20} /></button></div>
    <form onSubmit={submit} className="transaction-form">
      {mode === 'reminder' && <div className="segmented">{['Perawatan', 'Acara'].map((value) => <button key={value} disabled={busy} type="button" className={kind === value ? 'selected income' : ''} onClick={() => setKind(value)}>{value}</button>)}</div>}
      <label className="field"><span>{mode === 'debt' ? 'Nama pihak / pemberi hutang' : 'Judul pengingat'}</span><input autoFocus required maxLength={100} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={mode === 'debt' ? 'Contoh: Pinjaman ke Ibu' : 'Contoh: Ganti oli motor'} /></label>
      {mode === 'debt' && <label className="field amount-field"><span>Nominal hutang</span><div><span>Rp</span><input inputMode="numeric" required value={amount ? Number(amount).toLocaleString('id-ID') : ''} onChange={(e) => setAmount(e.target.value.replace(/\D/g, '').slice(0, 13))} placeholder="0" /></div></label>}
      {mode === 'reminder' && kind === 'Perawatan' ? <div className="form-row"><label className="field"><span>Terakhir dilakukan</span><input type="date" value={last} required onChange={(e) => setLast(e.target.value)} /></label><label className="field"><span>Interval (hari)</span><input type="number" min="1" max="36500" value={interval} required onChange={(e) => setInterval(e.target.value)} /></label></div> : <label className="field"><span>{mode === 'debt' ? 'Tanggal jatuh tempo' : 'Tanggal target'}</span><input type="date" value={date} required onChange={(e) => setDate(e.target.value)} /></label>}
      <label className="field"><span>Catatan <em>Opsional</em></span><input maxLength={4000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tambahkan keterangan" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button disabled={busy} className="primary-button submit-button" type="submit"><Check size={18} />{busy ? 'Menyimpan…' : 'Simpan'}</button>
    </form>
  </section></div>;
}
