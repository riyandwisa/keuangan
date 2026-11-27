import { useEffect, useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { api, apiMessage } from '../lib/api.js';

const idr = (value) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
const dateLabel = (value) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
function defaultDate(period) {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return today.startsWith(period) ? today : lastDate(period);
}
function lastDate(period) {
  const date = new Date(`${period}-01T00:00:00Z`);
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return date.toISOString().slice(0, 10);
}

export default function CashflowChart({ period, expensesOnly = false }) {
  const id = useId();
  const [scale, setScale] = useState('mingguan');
  const [selection, setSelection] = useState(() => ({ period, date: defaultDate(period) }));
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const anchor = selection.period === period ? selection.date : defaultDate(period);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    api.chart(scale, anchor).then((data) => { if (active) setResult(data); }).catch((failure) => { if (active) setError(apiMessage(failure)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scale, anchor, retry]);
  const values = result?.data ?? [];
  const maximum = Math.max(1, ...values.flatMap((item) => expensesOnly ? [item.pengeluaran] : [item.pemasukan, item.pengeluaran]));
  const label = { harian: 'harian', mingguan: 'mingguan', bulanan: 'bulanan' }[scale];
  const title = `${expensesOnly ? 'Pengeluaran' : 'Arus kas'} ${label}`;
  const income = values.reduce((sum, item) => sum + item.pemasukan, 0);
  const expense = values.reduce((sum, item) => sum + item.pengeluaran, 0);
  return <section className={`panel report-chart cashflow-chart ${expensesOnly ? 'expenses-only' : ''}`} aria-labelledby={`${id}-title`}>
    <div className="section-heading"><div><h2 id={`${id}-title`}>{title}</h2><p>{scale === 'harian' ? 'Ringkasan satu tanggal' : scale === 'mingguan' ? '7 hari hingga tanggal pilihan' : 'Seluruh hari dalam bulan pilihan'}</p></div><div className="chart-scale"><select aria-label="Rentang grafik" className="select-pill" value={scale} onChange={(event) => setScale(event.target.value)}><option value="harian">Harian</option><option value="mingguan">Mingguan</option><option value="bulanan">Bulanan</option></select><ChevronDown size={13} aria-hidden="true" /></div></div>
    {scale !== 'bulanan' && <label className="chart-date"><span>{scale === 'harian' ? 'Tanggal' : 'Sampai tanggal'}</span><input type="date" aria-label={scale === 'harian' ? 'Tanggal grafik' : 'Tanggal akhir grafik'} value={anchor} min={`${period}-01`} max={lastDate(period)} onChange={(event) => { if (event.target.value && event.currentTarget.validity.valid) setSelection({ period, date: event.target.value }); }} /></label>}
    {loading ? <p className="chart-status" role="status">Memuat grafik…</p> : error ? <div className="form-error" role="alert">{error}<button className="text-button" onClick={() => setRetry((value) => value + 1)}>Coba lagi</button></div> : <>
      <p className="chart-range-label">{result.periode.mulai === result.periode.sampai ? dateLabel(result.periode.mulai) : `${dateLabel(result.periode.mulai)} – ${dateLabel(result.periode.sampai)}`}</p>
      <div className={`report-bars cashflow-bars ${scale === 'bulanan' ? 'monthly-bars' : ''}`} role="img" aria-label={`${title}, ${dateLabel(result.periode.mulai)} sampai ${dateLabel(result.periode.sampai)}`}>
        {values.map((item, index) => {
          const day = Number(item.tanggal.slice(8));
          const showLabel = scale !== 'bulanan' || index === 0 || index === values.length - 1 || day % 5 === 0;
          return <div className="cashflow-column" key={item.tanggal} data-date={item.tanggal} title={`${dateLabel(item.tanggal)}: pemasukan ${idr(item.pemasukan)}, pengeluaran ${idr(item.pengeluaran)}`}><div className="paired-bars">{!expensesOnly && <i className="cashflow-income" style={{ height: `${item.pemasukan / maximum * 100}%` }} />}<i className="cashflow-expense" style={{ height: `${item.pengeluaran / maximum * 100}%` }} /></div><span>{showLabel ? day : '\u00a0'}</span></div>;
        })}
      </div>
      <div className="report-legend">{!expensesOnly && <span><i className="income-dot" />Pemasukan <strong>{idr(income)}</strong></span>}<span><i className="expense-dot" />Pengeluaran <strong>{idr(expense)}</strong></span></div>
      {income === 0 && expense === 0 && <p className="chart-empty">Belum ada transaksi pada rentang ini.</p>}
    </>}
  </section>;
}
