import { useMemo, useState } from 'react';
import { Search, ChevronLeft, ChevronRight, ArrowUpDown, Download } from 'lucide-react';
import { Card, inputCls, Button } from '../ui';
import { useI18n } from '../../i18n';

// Reusable admin table: search, column sort, filters, pagination, CSV export.
// columns: [{ key, label, render?(row), sort?(row) => value, csv?(row) }]
export default function DataTable({ rows, columns, searchKeys = [], filters, actions, pageSize = 12, empty, exportName, toolbar }) {
  const { t } = useI18n();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState(null);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let r = needle ? rows.filter((row) => searchKeys.some((k) => String(typeof row[k] === 'object' ? JSON.stringify(row[k]) : row[k] ?? '').toLowerCase().includes(needle))) : rows;
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      const val = col?.sort || ((x) => x[sort.key]);
      r = [...r].sort((a, b) => { const va = val(a), vb = val(b); return (va > vb ? 1 : va < vb ? -1 : 0) * sort.dir; });
    }
    return r;
  }, [rows, q, sort, columns, searchKeys]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const slice = filtered.slice(cur * pageSize, cur * pageSize + pageSize);

  const exportCsv = () => {
    const cols = columns.filter((c) => c.key !== '_actions');
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [cols.map((c) => esc(c.label)).join(','), ...filtered.map((r) => cols.map((c) => esc(c.csv ? c.csv(r) : r[c.key])).join(','))];
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    a.download = `${exportName || 'export'}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div>
      <div className="mb-3 flex flex-col gap-2 md:flex-row md:items-center">
        {searchKeys.length > 0 && <div className="relative md:w-72"><Search className="absolute left-3 top-3 h-4 w-4 text-ink-300" /><input className={`${inputCls} pl-9`} value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} placeholder={t('adm.search')} /></div>}
        <div className="flex flex-1 flex-wrap items-center gap-2">{filters}</div>
        <div className="flex gap-2">{toolbar}{exportName && <Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-4 w-4" />CSV</Button>}</div>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-ink-100 bg-ink-50/60 text-left text-xs uppercase tracking-wide text-ink-500">
              {columns.map((c) => (
                <th key={c.key} className="whitespace-nowrap px-3 py-2.5 font-semibold">
                  {c.key === '_actions' ? '' : <button className="inline-flex items-center gap-1 hover:text-ink-900" onClick={() => setSort((s) => ({ key: c.key, dir: s?.key === c.key ? -s.dir : 1 }))}>{c.label}<ArrowUpDown className="h-3 w-3 opacity-50" /></button>}
                </th>
              ))}
              {actions && <th className="px-3 py-2.5" />}
            </tr>
          </thead>
          <tbody>
            {slice.length === 0 && <tr><td colSpan={columns.length + 1} className="px-3 py-10 text-center text-ink-400">{empty || t('adm.empty')}</td></tr>}
            {slice.map((r) => (
              <tr key={r.id} className="border-b border-ink-50 hover:bg-ink-50/50">
                {columns.map((c) => <td key={c.key} className="px-3 py-2.5 align-middle text-ink-800">{c.render ? c.render(r) : String(r[c.key] ?? '—')}</td>)}
                {actions && <td className="whitespace-nowrap px-3 py-2 text-right">{actions(r)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <div className="mt-2 flex items-center justify-between text-xs text-ink-500">
        <span>{t('adm.rows', { n: filtered.length })}</span>
        <div className="flex items-center gap-1">
          <button className="rounded p-1 hover:bg-ink-100 disabled:opacity-30" disabled={cur === 0} onClick={() => setPage(cur - 1)} aria-label="prev"><ChevronLeft className="h-4 w-4" /></button>
          <span>{cur + 1} / {pages}</span>
          <button className="rounded p-1 hover:bg-ink-100 disabled:opacity-30" disabled={cur >= pages - 1} onClick={() => setPage(cur + 1)} aria-label="next"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}

export const Select = ({ value, onChange, options, className = '' }) => (
  <select className={`rounded-lg border border-ink-200 bg-white px-2.5 py-2 text-sm ${className}`} value={value} onChange={(e) => onChange(e.target.value)}>
    {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
);
