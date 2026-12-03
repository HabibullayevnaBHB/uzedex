import { useEffect, useMemo, useState } from 'react';
import { Search, Sparkles, Type, Link2, Plus, Trash2, Mic, FileText, Globe, Library, Check } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Empty, Modal, Segmented, Spinner, CAT_COLOR, inputCls } from '../components/ui';
import { useI18n } from '../i18n';
import { useData } from '../context/DataContext';
import { fetchPageText } from '../lib/ai';
import { CATEGORIES } from '../ml/classifier';
import { cosineSparse, cosineDense } from '../ml/text';

const SRC_ICON = { voice: Mic, text: FileText, link: Globe };

export default function Notes() {
  const { t, fmtDate } = useI18n();
  const { notes, createNote, updateNote, deleteNote, search, noteVecs, classifier, loading } = useData();
  const [tab, setTab] = useState('text');
  const [input, setInput] = useState('');
  const [adding, setAdding] = useState(false);
  const [addErr, setAddErr] = useState('');
  const [q, setQ] = useState('');
  const [mode, setMode] = useState('semantic');
  const [results, setResults] = useState(null);
  const [compare, setCompare] = useState(null);
  const [searching, setSearching] = useState(false);
  const [cat, setCat] = useState('all');
  const [open, setOpen] = useState(null);

  useEffect(() => {
    if (!q.trim()) { setResults(null); setCompare(null); return; }
    const h = setTimeout(async () => {
      setSearching(true);
      try {
        const [main, other] = await Promise.all([search(q, { mode }), search(q, { mode: mode === 'semantic' ? 'keyword' : 'semantic' })]);
        setResults(main); setCompare(other.length);
      } finally { setSearching(false); }
    }, 400);
    return () => clearTimeout(h);
  }, [q, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const add = async () => {
    setAddErr(''); setAdding(true);
    try {
      if (tab === 'link') {
        const url = input.trim().match(/^https?:\/\//) ? input.trim() : `https://${input.trim()}`;
        let page;
        try { page = await fetchPageText(url); } catch { setAddErr(t('notes.linkFail')); return; }
        await createNote({ text: page.text, source: 'link', url });
      } else {
        await createNote({ text: input.trim(), source: 'text' });
      }
      setInput('');
    } catch (e) { console.error(e); setAddErr(t('common.error')); } finally { setAdding(false); }
  };

  const list = useMemo(() => {
    const base = results ? results.map((r) => ({ ...r.note, _score: r.score, _method: r.method })) : notes;
    return cat === 'all' ? base : base.filter((n) => n.category === cat);
  }, [results, notes, cat]);

  const related = useMemo(() => {
    if (!open) return [];
    return notes.filter((n) => n.id !== open.id).map((n) => ({
      n, s: open.embedding && n.embedding ? cosineDense(open.embedding, n.embedding) : cosineSparse(noteVecs.get(open.id) || new Map(), noteVecs.get(n.id) || new Map())
    })).sort((a, b) => b.s - a.s).slice(0, 3).filter((x) => x.s > 0.05);
  }, [open, notes, noteVecs]);

  const prediction = useMemo(() => (open ? classifier.predict(`${open.title} ${open.text}`).slice(0, 3) : []), [open, classifier]);

  return (
    <div>
      <PageHeader title={t('notes.title')} subtitle={t('notes.subtitle')} />

      <Card className="p-4">
        <div className="mb-3"><Segmented value={tab} onChange={setTab} options={[{ value: 'text', label: t('notes.addText'), icon: Type }, { value: 'link', label: t('notes.addLink'), icon: Link2 }]} /></div>
        <div className="flex flex-col gap-2 sm:flex-row">
          {tab === 'text'
            ? <textarea className={`${inputCls} min-h-[80px] flex-1`} value={input} onChange={(e) => setInput(e.target.value)} placeholder={t('notes.textPh')} />
            : <input className={`${inputCls} flex-1`} value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://..." onKeyDown={(e) => e.key === 'Enter' && input.trim() && add()} />}
          <Button onClick={add} loading={adding} disabled={tab === 'text' ? input.trim().length < 15 : !input.trim()} className="sm:self-start"><Plus className="h-4 w-4" />{t('notes.save')}</Button>
        </div>
        {adding && <p className="mt-2 text-xs text-ink-500">{t('notes.processing')}</p>}
        {addErr && <p className="mt-2 text-sm text-red-600">{addErr}</p>}
      </Card>

      <div className="mt-6 flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-4 w-4 text-ink-300" />
          <input className={`${inputCls} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('notes.searchPh')} />
          {searching && <Spinner className="absolute right-3 top-2.5" />}
        </div>
        <Segmented value={mode} onChange={setMode} options={[{ value: 'semantic', label: t('notes.semantic'), icon: Sparkles }, { value: 'keyword', label: t('notes.keyword'), icon: Type }]} />
      </div>
      {results && (
        <p className="mt-2 text-sm text-ink-500">
          {t('notes.found', { n: results.length })} · <span className="text-ink-400">{mode === 'semantic' ? t('notes.keyword') : t('notes.semantic')}: {compare}</span>
        </p>
      )}

      <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
        {['all', ...CATEGORIES].map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`whitespace-nowrap rounded-full border px-3 py-1 text-sm font-medium ${cat === c ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-600 hover:bg-ink-50'}`}>{c === 'all' ? t('common.all') : t(`cat.${c}`)}</button>
        ))}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {loading ? <Spinner /> : list.length === 0 ? <div className="md:col-span-2 xl:col-span-3"><Empty icon={Library} title={results ? t('notes.noResults') : t('notes.empty')} text={results ? '' : t('notes.emptyText')} /></div> : list.map((n) => {
          const Icon = SRC_ICON[n.source] || FileText;
          return (
            <Card key={n.id} className="flex cursor-pointer flex-col p-4 transition hover:border-ink-200 hover:shadow-md" onClick={() => setOpen(n)}>
              <div className="flex items-center justify-between gap-2 text-xs text-ink-400">
                <span className="flex items-center gap-1.5"><Icon className="h-3.5 w-3.5" />{t(`src.${n.source}`)} · {fmtDate(n.createdAt)}</span>
                {n._score != null && n._method !== 'keyword' && <span className="font-semibold text-brand-600">{Math.round(n._score * 100)}%</span>}
              </div>
              <h3 className="mt-2 font-serif text-lg font-bold leading-snug text-ink-900">{n.title}</h3>
              <p className="mt-1 line-clamp-3 flex-1 text-sm text-ink-600">{n.summary}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Badge color={CAT_COLOR[n.category]}>{t(`cat.${n.category}`)}</Badge>
                {(n.tags || []).slice(0, 3).map((tg) => <Badge key={tg}>#{tg}</Badge>)}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title} wide>
        {open && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-sm text-ink-500">
              <span>{fmtDate(open.createdAt, { dateStyle: 'medium', timeStyle: 'short' })}</span>·<span>{t(`src.${open.source}`)}</span>
              {open.url && <a href={open.url} target="_blank" rel="noreferrer" className="truncate text-brand-600 hover:underline">{open.url}</a>}
            </div>
            <div className="rounded-lg border-l-4 border-gold-400 bg-amber-50/50 p-4"><p className="text-xs font-semibold uppercase tracking-wide text-amber-800">{t('notes.summary')}</p><p className="mt-1 text-ink-800">{open.summary}</p></div>
            <div className="prose-note whitespace-pre-wrap text-sm leading-relaxed text-ink-700">{open.text}</div>
            <div className="flex flex-wrap gap-1.5">{(open.tags || []).map((tg) => <Badge key={tg} color="brand">#{tg}</Badge>)}{(open.skills || []).map((s) => <Badge key={s} color="green">{s}</Badge>)}</div>

            <div className="rounded-lg border border-ink-100 p-4">
              <p className="text-sm font-semibold text-ink-900">{t('notes.category')}</p>
              <p className="mt-1 text-xs text-ink-500">{t('notes.mlHint')}: {prediction.map((p) => `${t(`cat.${p.label}`)} ${Math.round(p.p * 100)}%`).join(' · ')}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <select className="rounded-lg border border-ink-200 px-2 py-1.5 text-sm" value={open.category} onChange={async (e) => { const u = { ...open, category: e.target.value, categoryConfirmed: true }; await updateNote(u); setOpen(u); }}>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}
                </select>
                {!open.categoryConfirmed ? <Button size="sm" variant="outline" onClick={async () => { const u = { ...open, categoryConfirmed: true }; await updateNote(u); setOpen(u); }}><Check className="h-3.5 w-3.5" />{t('notes.confirm')}</Button> : <Badge color="green"><Check className="h-3 w-3" />{t('notes.confirmed')}</Badge>}
              </div>
            </div>

            {related.length > 0 && (
              <div>
                <p className="text-sm font-semibold text-ink-900">{t('notes.related')}</p>
                <ul className="mt-2 space-y-1.5">{related.map(({ n, s }) => <li key={n.id}><button className="text-left text-sm text-brand-700 hover:underline" onClick={() => setOpen(n)}>{n.title}</button> <span className="text-xs text-ink-400">{Math.round(s * 100)}%</span></li>)}</ul>
              </div>
            )}
            <div className="flex justify-end border-t border-ink-100 pt-4">
              <Button variant="ghost" className="text-red-600 hover:bg-red-50" onClick={async () => { if (confirm(t('notes.confirmDelete'))) { await deleteNote(open.id); setOpen(null); } }}><Trash2 className="h-4 w-4" />{t('common.delete')}</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
