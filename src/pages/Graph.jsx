import { useMemo, useState } from 'react';
import { Network } from 'lucide-react';
import { Card, PageHeader, Empty, Badge, CLUSTER_COLORS } from '../components/ui';
import { useI18n } from '../i18n';
import { useData } from '../context/DataContext';
import { kmeans, densify } from '../ml/kmeans';
import { cosineDense } from '../ml/text';

const W = 800, H = 520;

function layout(n, edges, labels) {
  let s = 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const k = Math.max(...labels, 0) + 1;
  // start each cluster around its own anchor so clusters separate visually
  const anchors = Array.from({ length: k }, (_, i) => ({ x: W / 2 + Math.cos((i / k) * 2 * Math.PI) * 200, y: H / 2 + Math.sin((i / k) * 2 * Math.PI) * 150 }));
  const p = Array.from({ length: n }, (_, i) => ({ x: anchors[labels[i]].x + (rand() - 0.5) * 80, y: anchors[labels[i]].y + (rand() - 0.5) * 80, vx: 0, vy: 0 }));
  for (let it = 0; it < 300; it++) {
    const cool = 1 - it / 300;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = p[i].x - p[j].x, dy = p[i].y - p[j].y; const d2 = dx * dx + dy * dy + 0.01; const f = 2200 / d2;
      p[i].vx += dx * f / Math.sqrt(d2); p[i].vy += dy * f / Math.sqrt(d2); p[j].vx -= dx * f / Math.sqrt(d2); p[j].vy -= dy * f / Math.sqrt(d2);
    }
    for (const e of edges) {
      const a = p[e.a], b = p[e.b]; const dx = b.x - a.x, dy = b.y - a.y; const d = Math.sqrt(dx * dx + dy * dy) || 1; const f = (d - 90) * 0.02 * e.w;
      a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f;
    }
    for (let i = 0; i < n; i++) {
      const an = anchors[labels[i]];
      p[i].vx += (an.x - p[i].x) * 0.01; p[i].vy += (an.y - p[i].y) * 0.01;
      p[i].x = Math.min(W - 40, Math.max(40, p[i].x + p[i].vx * cool)); p[i].y = Math.min(H - 30, Math.max(30, p[i].y + p[i].vy * cool));
      p[i].vx *= 0.5; p[i].vy *= 0.5;
    }
  }
  return p;
}

export default function Graph() {
  const { t } = useI18n();
  const { notes, noteVecs } = useData();
  const [sel, setSel] = useState(null);

  const g = useMemo(() => {
    if (notes.length < 2) return null;
    const useEmb = notes.every((n) => n.embedding);
    // Offline: TF-IDF vectors + the (ML-predicted / confirmed) topic as extra dimensions,
    // because cross-lingual notes share few words.
    const cats = ['dev', 'data', 'design', 'business', 'science', 'languages'];
    const vectors = useEmb ? notes.map((n) => n.embedding) : densify(notes.map((n) => noteVecs.get(n.id) || new Map())).vectors.map((v, i) => [...v, ...cats.map((c) => (notes[i].category === c ? 0.45 : 0))]);
    const k = Math.min(6, Math.max(2, Math.round(Math.sqrt(notes.length / 1.5))));
    const { labels } = kmeans(vectors, k);
    const thr = useEmb ? 0.62 : 0.3;
    const edges = [];
    for (let i = 0; i < notes.length; i++) {
      const sims = notes.map((_, j) => ({ j, s: j === i ? -1 : cosineDense(vectors[i], vectors[j]) })).sort((a, b) => b.s - a.s).slice(0, 3);
      sims.forEach(({ j, s }, rank) => {
        if ((s > thr || (rank === 0 && s > 0.02)) && !edges.some((e) => (e.a === i && e.b === j) || (e.a === j && e.b === i))) edges.push({ a: i, b: j, w: Math.min(1, s) });
      });
    }
    const pos = layout(notes.length, edges, labels);
    // name each cluster by its most frequent tag
    const names = {};
    for (let c = 0; c < k; c++) {
      const freq = {};
      notes.forEach((n, i) => labels[i] === c && (n.tags || []).forEach((tg) => (freq[tg] = (freq[tg] || 0) + 1)));
      names[c] = Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] || `#${c + 1}`;
    }
    return { labels, edges, pos, names, k, method: useEmb ? 'Gemini embeddings' : 'TF-IDF' };
  }, [notes, noteVecs]);

  if (!g) return (<div><PageHeader title={t('graph.title')} subtitle={t('graph.subtitle')} /><Empty icon={Network} title={t('graph.empty')} /></div>);
  const selNote = sel != null ? notes[sel] : null;
  const neighbors = new Set(sel != null ? g.edges.filter((e) => e.a === sel || e.b === sel).flatMap((e) => [e.a, e.b]) : []);

  return (
    <div>
      <PageHeader title={t('graph.title')} subtitle={t('graph.subtitle')} />
      <div className="grid gap-4 lg:grid-cols-4">
        <Card className="overflow-hidden lg:col-span-3">
          <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full bg-[radial-gradient(#e6eaf0_1px,transparent_1px)] [background-size:20px_20px]" onClick={() => setSel(null)}>
            {g.edges.map((e, i) => (
              <line key={i} x1={g.pos[e.a].x} y1={g.pos[e.a].y} x2={g.pos[e.b].x} y2={g.pos[e.b].y} stroke={sel != null && (e.a === sel || e.b === sel) ? '#1d54c4' : '#cdd5e0'} strokeWidth={1 + e.w * 2} opacity={sel != null && !(e.a === sel || e.b === sel) ? 0.3 : 1} />
            ))}
            {notes.map((n, i) => {
              const dim = sel != null && sel !== i && !neighbors.has(i);
              return (
                <g key={n.id} transform={`translate(${g.pos[i].x},${g.pos[i].y})`} className="cursor-pointer" opacity={dim ? 0.3 : 1} onClick={(e) => { e.stopPropagation(); setSel(i); }}>
                  <circle r={sel === i ? 13 : 10} fill={CLUSTER_COLORS[g.labels[i] % CLUSTER_COLORS.length]} stroke="#fff" strokeWidth="3" />
                  <text y="24" textAnchor="middle" className="fill-ink-700 text-[11px] font-medium">{n.title.length > 22 ? n.title.slice(0, 21) + '…' : n.title}</text>
                </g>
              );
            })}
          </svg>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <p className="text-sm font-semibold text-ink-900">{t('graph.clusters', { k: g.k })}</p>
            <p className="mt-0.5 text-xs text-ink-400">K-means · {g.method}</p>
            <ul className="mt-3 space-y-2">
              {Array.from({ length: g.k }, (_, c) => (
                <li key={c} className="flex items-center gap-2 text-sm"><span className="h-3 w-3 rounded-full" style={{ background: CLUSTER_COLORS[c % CLUSTER_COLORS.length] }} /><span className="flex-1 text-ink-700">{g.names[c]}</span><span className="text-ink-400">{g.labels.filter((l) => l === c).length}</span></li>
              ))}
            </ul>
          </Card>
          {selNote ? (
            <Card className="p-4">
              <p className="font-serif font-bold text-ink-900">{selNote.title}</p>
              <p className="mt-1 text-sm text-ink-600">{selNote.summary}</p>
              <div className="mt-2 flex flex-wrap gap-1">{(selNote.tags || []).map((tg) => <Badge key={tg}>#{tg}</Badge>)}</div>
              <p className="mt-3 text-xs text-ink-400">{t('graph.links', { n: neighbors.size ? neighbors.size - 1 : 0 })}</p>
            </Card>
          ) : <p className="px-1 text-sm text-ink-400">{t('graph.hint')}</p>}
        </div>
      </div>
    </div>
  );
}
