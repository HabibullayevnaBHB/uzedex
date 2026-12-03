import { useState } from 'react';
import { fmtSum } from '../../lib/commerce';

// Validated categorical order (dataviz validator: CVD + normal-vision pass on light surface).
// Gold is below 3:1 contrast, so every chart ships a legend with values and a table view.
export const SERIES_COLORS = ['#1d54c4', '#c99a36', '#0f8a6a', '#8b3fd1'];

export const short = (n) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)} mlrd` : n >= 1e6 ? `${(n / 1e6).toFixed(1)} mln` : n >= 1e3 ? `${Math.round(n / 1e3)} k` : String(Math.round(n)));
const niceMax = (v) => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / p) * p; };

export function Legend({ items }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-600">
      {items.map((it) => <span key={it.label} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: it.color }} />{it.label}{it.value != null && <b className="text-ink-900">{it.value}</b>}</span>)}
    </div>
  );
}

// Stacked monthly bars. data: [{ label, values: { key: number } }], series: [{ key, label }]
export function StackedBars({ data, series, height = 220, unit = '' }) {
  const [hover, setHover] = useState(null);
  const W = 640, H = height, padL = 52, padB = 26, padT = 10;
  const totals = data.map((d) => series.reduce((a, s) => a + (d.values[s.key] || 0), 0));
  const max = niceMax(Math.max(...totals, 1));
  const bw = (W - padL - 8) / data.length;
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHover(null)}>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}><line x1={padL} x2={W - 4} y1={y(max * f)} y2={y(max * f)} stroke="#e6eaf0" strokeWidth="1" /><text x={padL - 6} y={y(max * f) + 4} textAnchor="end" className="fill-ink-400 text-[10px]">{short(max * f)}</text></g>
        ))}
        {data.map((d, i) => {
          let acc = 0;
          const x = padL + i * bw + bw * 0.18, w = bw * 0.64;
          return (
            <g key={d.label} onMouseEnter={() => setHover(i)}>
              <rect x={padL + i * bw} y={padT} width={bw} height={H - padT - padB} fill={hover === i ? 'rgba(15,42,74,0.04)' : 'transparent'} />
              {series.map((s, si) => {
                const v = d.values[s.key] || 0; if (!v) return null;
                const y0 = y(acc), y1 = y(acc + v); acc += v;
                const top = si === series.length - 1 || series.slice(si + 1).every((s2) => !(d.values[s2.key] || 0));
                const h = Math.max(0, y0 - y1 - 2);
                return <rect key={s.key} x={x} y={y1} width={w} height={h} rx={top ? 3 : 0} fill={SERIES_COLORS[si]} />;
              })}
              <text x={padL + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="fill-ink-500 text-[10px]">{d.label}</text>
            </g>
          );
        })}
      </svg>
      {hover != null && (
        <div className="pointer-events-none absolute top-2 z-10 min-w-[180px] rounded-lg border border-ink-100 bg-white p-2.5 text-xs shadow-lg" style={{ left: `${Math.min(70, ((hover + 0.5) / data.length) * 100)}%` }}>
          <p className="mb-1 font-semibold text-ink-900">{data[hover].label}</p>
          {series.map((s, si) => <p key={s.key} className="flex justify-between gap-3"><span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: SERIES_COLORS[si] }} />{s.label}</span><b>{fmtSum(data[hover].values[s.key] || 0)}{unit}</b></p>)}
          <p className="mt-1 flex justify-between border-t border-ink-100 pt-1"><span>Σ</span><b>{fmtSum(totals[hover])}{unit}</b></p>
        </div>
      )}
    </div>
  );
}

// Single-series line with area + crosshair tooltip. data: [{ label, value }]
export function LineChart({ data, height = 200, color = '#1d54c4', format = (v) => v, width = 640 }) {
  const [hover, setHover] = useState(null);
  const W = width, H = height, padL = 56, padB = 26, padT = 12;
  const max = niceMax(Math.max(...data.map((d) => d.value), 1));
  const x = (i) => padL + (i / Math.max(1, data.length - 1)) * (W - padL - 12);
  const y = (v) => padT + (H - padT - padB) * (1 - v / max);
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(' ');
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(data.length - 1, Math.round(((px - padL) / (W - padL - 12)) * (data.length - 1))))); }}>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={padL} x2={W - 4} y1={y(max * f)} y2={y(max * f)} stroke="#e6eaf0" /><text x={padL - 6} y={y(max * f) + 4} textAnchor="end" className="fill-ink-400 text-[10px]">{short(max * f)}</text></g>)}
        <polygon points={`${x(0)},${y(0)} ${pts} ${x(data.length - 1)},${y(0)}`} fill={color} opacity="0.08" />
        <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
        {data.map((d, i) => (i % Math.ceil(data.length / 12) === 0) && <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-ink-500 text-[10px]">{d.label}</text>)}
        {hover != null && <><line x1={x(hover)} x2={x(hover)} y1={padT} y2={H - padB} stroke="#a3b1c4" strokeDasharray="3 3" /><circle cx={x(hover)} cy={y(data[hover].value)} r="5" fill={color} stroke="#fff" strokeWidth="2" /></>}
      </svg>
      {hover != null && <div className="pointer-events-none absolute top-1 rounded-lg border border-ink-100 bg-white px-2.5 py-1.5 text-xs shadow" style={{ left: `${Math.min(80, (hover / Math.max(1, data.length - 1)) * 100)}%` }}><b>{data[hover].label}</b>: {format(data[hover].value)}</div>}
    </div>
  );
}

// Donut for part-to-whole (≤ 4 slices), center shows total.
export function Donut({ items, center, sub }) {
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  let acc = 0;
  const R = 42, C = 2 * Math.PI * R;
  return (
    <div className="flex flex-col items-center gap-4">
      <svg viewBox="0 0 100 100" className="h-40 w-40 shrink-0 -rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" stroke="#f4f6f9" strokeWidth="12" />
        {items.map((it, i) => { const len = (it.value / total) * C; const el = <circle key={it.label} cx="50" cy="50" r={R} fill="none" stroke={SERIES_COLORS[i]} strokeWidth="12" strokeDasharray={`${Math.max(0, len - 1.2)} ${C}`} strokeDashoffset={-acc}><title>{`${it.label}: ${fmtSum(it.value)}`}</title></circle>; acc += len; return el; })}
        <g className="rotate-90" style={{ transformOrigin: '50px 50px' }}><text x="50" y="49" textAnchor="middle" className="fill-ink-900 text-[11px] font-bold">{center}</text><text x="50" y="61" textAnchor="middle" className="fill-ink-400 text-[6px]">{sub}</text></g>
      </svg>
      <ul className="w-full space-y-2 text-sm">
        {items.map((it, i) => <li key={it.label} className="flex items-center justify-between gap-3"><span className="flex items-center gap-2 text-ink-700"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: SERIES_COLORS[i] }} />{it.label}</span><span className="text-ink-900"><b>{fmtSum(it.value)}</b> <span className="text-xs text-ink-400">{Math.round((it.value / total) * 100)}%</span></span></li>)}
      </ul>
    </div>
  );
}

// Horizontal ranked bars (single series).
export function HBars({ items, color = '#1d54c4', format = fmtSum }) {
  const max = Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className="space-y-2.5">
      {items.map((it) => (
        <li key={it.label}>
          <div className="flex justify-between text-sm"><span className="truncate text-ink-700">{it.label}</span><b className="text-ink-900">{format(it.value)}</b></div>
          <div className="mt-1 h-2 rounded-full bg-ink-50"><div className="h-2 rounded-full" style={{ width: `${(it.value / max) * 100}%`, background: color }} /></div>
        </li>
      ))}
    </ul>
  );
}
