import { X, Loader2 } from 'lucide-react';
import { useEffect } from 'react';

export function Button({ variant = 'primary', size = 'md', className = '', loading, children, ...p }) {
  const v = {
    primary: 'bg-ink-900 text-white hover:bg-ink-800 shadow-sm',
    brand: 'bg-brand-600 text-white hover:bg-brand-700 shadow-sm',
    outline: 'border border-ink-200 bg-white text-ink-800 hover:bg-ink-50',
    ghost: 'text-ink-600 hover:bg-ink-100',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    gold: 'bg-gold-400 text-ink-950 hover:bg-gold-500'
  }[variant];
  const s = { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4 text-sm', lg: 'h-12 px-6 text-base' }[size];
  return (
    <button className={`inline-flex items-center justify-center gap-2 rounded-lg font-medium transition disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 ${v} ${s} ${className}`} disabled={loading || p.disabled} {...p}>
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  );
}

export const Card = ({ className = '', children, ...p }) => (
  <div className={`rounded-xl border border-ink-100 bg-white shadow-[0_1px_2px_rgba(15,42,74,0.04)] ${className}`} {...p}>{children}</div>
);

export const Badge = ({ color = 'ink', className = '', children }) => {
  const c = {
    ink: 'bg-ink-100 text-ink-700', brand: 'bg-brand-50 text-brand-700', gold: 'bg-amber-50 text-amber-800',
    green: 'bg-emerald-50 text-emerald-700', red: 'bg-red-50 text-red-700', violet: 'bg-violet-50 text-violet-700'
  }[color];
  return <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium ${c} ${className}`}>{children}</span>;
};

export const CAT_COLOR = { dev: 'brand', data: 'violet', design: 'gold', business: 'green', science: 'ink', languages: 'red' };
export const CLUSTER_COLORS = ['#1d54c4', '#c99a36', '#0f8a6a', '#8b3fd1', '#d14b3f', '#3a4a61', '#0e7490', '#b45309'];

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-serif text-2xl font-bold text-ink-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-sm text-ink-500">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export const Empty = ({ icon: Icon, title, text, action }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-ink-200 bg-white/60 px-6 py-12 text-center">
    {Icon && <Icon className="mb-3 h-10 w-10 text-ink-300" />}
    <p className="font-semibold text-ink-800">{title}</p>
    {text && <p className="mt-1 max-w-md text-sm text-ink-500">{text}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const Spinner = ({ className = '' }) => <Loader2 className={`h-5 w-5 animate-spin text-ink-400 ${className}`} />;

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/40 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div className={`max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white shadow-xl sm:rounded-2xl ${wide ? 'sm:max-w-3xl' : 'sm:max-w-lg'}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-ink-100 bg-white px-5 py-4">
          <h2 className="font-serif text-lg font-bold text-ink-900">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-ink-400 hover:bg-ink-100" aria-label="close"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Segmented({ value, onChange, options }) {
  return (
    <div className="inline-flex rounded-lg border border-ink-200 bg-ink-50 p-0.5">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition ${value === o.value ? 'bg-white text-ink-900 shadow-sm' : 'text-ink-500 hover:text-ink-800'}`}>
          {o.icon && <o.icon className="h-4 w-4" />}{o.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ icon: Icon, label, value, hint, tone = 'ink' }) {
  const tones = { ink: 'bg-ink-100 text-ink-700', brand: 'bg-brand-50 text-brand-600', gold: 'bg-amber-50 text-amber-700', green: 'bg-emerald-50 text-emerald-700' };
  return (
    <Card className="p-4">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${tones[tone]}`}><Icon className="h-5 w-5" /></div>
        <div className="min-w-0">
          <p className="truncate text-xs font-medium uppercase tracking-wide text-ink-400">{label}</p>
          <p className="text-2xl font-bold text-ink-900">{value}</p>
        </div>
      </div>
      {hint && <p className="mt-2 text-xs text-ink-500">{hint}</p>}
    </Card>
  );
}

export const Field = ({ label, children }) => (
  <label className="block">
    <span className="mb-1 block text-sm font-medium text-ink-700">{label}</span>
    {children}
  </label>
);

export const inputCls = 'w-full rounded-lg border border-ink-200 bg-white px-3 py-2.5 text-sm text-ink-900 placeholder:text-ink-300 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100';
