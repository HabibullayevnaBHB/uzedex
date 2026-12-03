import { useEffect, useState } from 'react';
import { Modal, Button, Field, inputCls } from '../ui';
import { useI18n } from '../../i18n';

// Schema-driven create/edit form used by every admin CRUD screen.
// fields: [{ key, label, type: text|email|number|select|textarea|checkbox|date|password|multilang, options, required, step, hint }]
export default function EntityForm({ open, onClose, title, fields, initial, onSubmit, submitLabel }) {
  const { t } = useI18n();
  const [v, setV] = useState(initial || {});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { setV(initial || {}); setErr(''); }, [initial, open]);
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }));

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await onSubmit(v); onClose(); } catch (ex) { setErr(ex.message || t('common.error')); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} wide={fields.length > 6}>
      <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
        {fields.map((f) => {
          const full = f.type === 'textarea' || f.type === 'multilang' || f.full;
          let input;
          if (f.type === 'select') input = <select className={inputCls} value={v[f.key] ?? ''} required={f.required} onChange={(e) => set(f.key, e.target.value)}>{!f.required && <option value="">—</option>}{f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
          else if (f.type === 'textarea') input = <textarea rows={3} className={inputCls} value={v[f.key] ?? ''} required={f.required} onChange={(e) => set(f.key, e.target.value)} />;
          else if (f.type === 'checkbox') input = <label className="flex h-[42px] items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-ink-900" checked={!!v[f.key]} onChange={(e) => set(f.key, e.target.checked)} />{f.checkLabel || ''}</label>;
          else if (f.type === 'date') input = <input type="date" className={inputCls} value={v[f.key] ? new Date(v[f.key]).toISOString().slice(0, 10) : ''} required={f.required} onChange={(e) => set(f.key, e.target.value ? new Date(e.target.value).getTime() : null)} />;
          else if (f.type === 'multilang') input = (
            <div className="grid gap-2 sm:grid-cols-3">{['uz', 'ru', 'en'].map((l) => <input key={l} className={inputCls} placeholder={l.toUpperCase()} required={f.required && l === 'uz'} value={(typeof v[f.key] === 'object' ? v[f.key]?.[l] : l === 'uz' ? v[f.key] : '') ?? ''} onChange={(e) => set(f.key, { ...(typeof v[f.key] === 'object' ? v[f.key] : { uz: v[f.key] || '' }), [l]: e.target.value })} />)}</div>
          );
          else input = <input type={f.type || 'text'} step={f.step} min={f.min} className={inputCls} value={v[f.key] ?? ''} required={f.required} minLength={f.minLength} onChange={(e) => set(f.key, f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} />;
          return <div key={f.key} className={full ? 'sm:col-span-2' : ''}><Field label={f.label}>{input}</Field>{f.hint && <p className="mt-1 text-xs text-ink-400">{f.hint}</p>}</div>;
        })}
        {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{err}</p>}
        <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="ghost" onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" loading={busy}>{submitLabel || t('common.save')}</Button></div>
      </form>
    </Modal>
  );
}

export function ConfirmButton({ children, onConfirm, message, ...p }) {
  const { t } = useI18n();
  return <Button {...p} onClick={() => { if (window.confirm(message || t('adm.confirm'))) onConfirm(); }}>{children}</Button>;
}
