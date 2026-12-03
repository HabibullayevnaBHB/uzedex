import { useState } from 'react';
import { BarChart3, Table2 } from 'lucide-react';
import { Card, Badge } from '../../components/ui';
import { useI18n } from '../../i18n';
import { STATUS_COLOR } from './util';

export function ChartCard({ title, sub, legend, children, table, className = '', action }) {
  const { t } = useI18n();
  const [view, setView] = useState('chart');
  return (
    <Card className={`p-5 ${className}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0"><h3 className="font-semibold text-ink-900">{title}</h3>{sub && <p className="text-xs text-ink-500">{sub}</p>}</div>
        <div className="flex shrink-0 items-center gap-1">
          {action}
          {table && (
            <div className="inline-flex rounded-lg border border-ink-200 p-0.5">
              <button onClick={() => setView('chart')} className={`rounded-md p-1.5 ${view === 'chart' ? 'bg-ink-900 text-white' : 'text-ink-500'}`} title={t('adm.chart')} aria-label={t('adm.chart')}><BarChart3 className="h-3.5 w-3.5" /></button>
              <button onClick={() => setView('table')} className={`rounded-md p-1.5 ${view === 'table' ? 'bg-ink-900 text-white' : 'text-ink-500'}`} title={t('adm.table')} aria-label={t('adm.table')}><Table2 className="h-3.5 w-3.5" /></button>
            </div>
          )}
        </div>
      </div>
      {legend && view === 'chart' && <div className="mb-3">{legend}</div>}
      {view === 'chart' ? children : <MiniTable {...table} />}
    </Card>
  );
}

export function MiniTable({ head, rows }) {
  return (
    <div className="max-h-72 overflow-auto">
      <table className="w-full text-sm">
        <thead><tr className="border-b border-ink-100 text-left text-xs uppercase text-ink-500">{head.map((h, i) => <th key={i} className={`px-2 py-1.5 font-semibold ${i ? 'text-right' : ''}`}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-ink-50">{r.map((c, j) => <td key={j} className={`px-2 py-1.5 ${j ? 'text-right font-medium text-ink-900' : 'text-ink-700'}`}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}

export function Kpi({ icon: Icon, label, value, hint, tone = 'ink', onClick }) {
  const tones = { ink: 'bg-ink-100 text-ink-700', brand: 'bg-brand-50 text-brand-600', gold: 'bg-amber-50 text-amber-700', green: 'bg-emerald-50 text-emerald-700', red: 'bg-red-50 text-red-700', violet: 'bg-violet-50 text-violet-700' };
  const C = onClick ? 'button' : 'div';
  return (
    <C onClick={onClick} className={`rounded-xl border border-ink-100 bg-white p-4 text-left shadow-[0_1px_2px_rgba(15,42,74,0.04)] ${onClick ? 'transition hover:border-ink-300' : ''}`}>
      <div className="flex items-center gap-3">
        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tones[tone]}`}><Icon className="h-[18px] w-[18px]" /></div>
        <p className="min-w-0 text-xs font-medium uppercase leading-tight tracking-wide text-ink-500 [overflow-wrap:anywhere]">{label}</p>
      </div>
      <p className="mt-2 truncate text-2xl font-bold text-ink-900">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-ink-500">{hint}</p>}
    </C>
  );
}

export function StatusBadge({ s }) {
  const { t } = useI18n();
  return <Badge color={STATUS_COLOR[s] || 'ink'}>{t(`adm.st.${s}`)}</Badge>;
}

export function AdminTitle({ title, sub, action }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div><h1 className="font-serif text-2xl font-bold text-ink-900">{title}</h1>{sub && <p className="mt-1 max-w-3xl text-sm text-ink-500">{sub}</p>}</div>
      {action && <div className="flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function Tabs({ value, onChange, items }) {
  return (
    <div className="mb-4 flex gap-1 overflow-x-auto border-b border-ink-100">
      {items.map((it) => (
        <button key={it.value} onClick={() => onChange(it.value)} className={`-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium ${value === it.value ? 'border-ink-900 text-ink-900' : 'border-transparent text-ink-500 hover:text-ink-800'}`}>
          {it.label}{it.count != null && <span className={`ml-1.5 rounded-full px-1.5 text-xs ${it.alert ? 'bg-amber-100 text-amber-800' : 'bg-ink-100 text-ink-600'}`}>{it.count}</span>}
        </button>
      ))}
    </div>
  );
}

export const IconBtn = ({ icon: Icon, title, onClick, tone = 'ink', disabled }) => (
  <button onClick={onClick} disabled={disabled} title={title} aria-label={title} className={`rounded-md p-1.5 disabled:opacity-30 ${tone === 'red' ? 'text-red-600 hover:bg-red-50' : tone === 'green' ? 'text-emerald-700 hover:bg-emerald-50' : 'text-ink-500 hover:bg-ink-100 hover:text-ink-900'}`}><Icon className="h-4 w-4" /></button>
);
