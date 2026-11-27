import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export default function SettingsDialog({ title, onClose, busy = false, children }) {
  const ref = useRef(null);
  const titleId = useId();
  const closeRef = useRef(onClose);
  const busyRef = useRef(busy);
  closeRef.current = onClose;
  busyRef.current = busy;
  useEffect(() => {
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const selector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], summary, [tabindex="0"]';
    (ref.current.querySelector('[data-initial-focus]') || ref.current.querySelector(selector) || ref.current).focus();
    function keydown(event) {
      if (event.key === 'Escape' && !busyRef.current) { event.preventDefault(); closeRef.current(); }
      if (event.key !== 'Tab') return;
      const elements = [...ref.current.querySelectorAll(selector)].filter((element) => element.getClientRects().length);
      const first = elements[0], last = elements.at(-1);
      if (!first) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', keydown);
    return () => { document.removeEventListener('keydown', keydown); document.body.style.overflow = overflow; if (previous?.isConnected) previous.focus(); };
  }, []);
  return <div className="modal-backdrop" onMouseDown={(event) => !busy && event.target === event.currentTarget && onClose()}>
    <section ref={ref} tabIndex={-1} className="sheet settings-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div className="sheet-handle" />
      <div className="sheet-header"><div><p className="eyebrow">PENGATURAN KELUARGA</p><h2 id={titleId}>{title}</h2></div><button disabled={busy} className="icon-button" onClick={onClose} aria-label="Tutup"><X size={20} /></button></div>
      {children}
    </section>
  </div>;
}
