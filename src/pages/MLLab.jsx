import { useMemo, useState } from 'react';
import { FlaskConical, Brain, Search, Network, Cpu, Sparkles } from 'lucide-react';
import { Card, PageHeader, Badge, inputCls } from '../components/ui';
import { useI18n } from '../i18n';
import { useData } from '../context/DataContext';
import { crossValidate, CATEGORIES } from '../ml/classifier';
import { PRIOR_WEIGHTS } from '../ml/recall';
import { aiMode, LIMITS } from '../lib/ai';

export default function MLLab() {
  const { t } = useI18n();
  const { classifier, recallModel, reviews, notes } = useData();
  const cv = useMemo(() => crossValidate(5), []);
  const [txt, setTxt] = useState('');
  const pred = useMemo(() => (txt.trim().length > 3 ? classifier.predict(txt) : []), [txt, classifier]);
  const confirmed = notes.filter((n) => n.categoryConfirmed).length;
  const embedded = notes.filter((n) => n.embedding).length;

  // Calibration: bucket predictions made before each review vs actual outcome.
  const calib = useMemo(() => {
    const b = [[0, 0.5], [0.5, 0.7], [0.7, 0.85], [0.85, 1.01]].map(([lo, hi]) => {
      const rs = reviews.filter((r) => r.predicted >= lo && r.predicted < hi);
      return { lo, hi, n: rs.length, actual: rs.length ? rs.filter((r) => r.y).length / rs.length : null };
    });
    return b;
  }, [reviews]);
  const loss = recallModel.loss;
  const lossPts = loss.length > 1 ? (() => {
    const win = 5; const sm = loss.map((_, i) => { const s = loss.slice(Math.max(0, i - win), i + 1); return s.reduce((a, b) => a + b, 0) / s.length; });
    const mx = Math.max(...sm, 0.01);
    return sm.map((v, i) => `${(i / (sm.length - 1)) * 300},${100 - (v / mx) * 90}`).join(' ');
  })() : null;
  const featNames = ['bias', 'log(reps)', '−log(lapses)', '−elapsed/interval', 'ease', 'last grade'];

  return (
    <div>
      <PageHeader title={t('ml.title')} subtitle={t('ml.subtitle')} />
      <div className="grid gap-4 md:grid-cols-2">
        {/* Classifier */}
        <Card className="p-5">
          <div className="flex items-center gap-2"><FlaskConical className="h-5 w-5 text-violet-600" /><h2 className="font-semibold text-ink-900">{t('ml.nb')}</h2></div>
          <p className="mt-1 text-sm text-ink-500">{t('ml.nbText')}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <Badge color="violet">{t('ml.cvAcc')}: {Math.round(cv.accuracy * 100)}%</Badge>
            <Badge>{t('ml.trainSize')}: {cv.n} + {confirmed}</Badge>
            <Badge>{t('ml.vocab')}: {classifier.vocab.size}</Badge>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="text-[11px]">
              <thead><tr><th />{CATEGORIES.map((c) => <th key={c} className="px-1 font-medium text-ink-400">{t(`cat.${c}`).slice(0, 5)}</th>)}</tr></thead>
              <tbody>
                {CATEGORIES.map((r) => {
                  const rowTotal = Object.values(cv.confusion[r]).reduce((a, b) => a + b, 0) || 1;
                  return (
                    <tr key={r}><td className="pr-2 font-medium text-ink-500">{t(`cat.${r}`).slice(0, 8)}</td>
                      {CATEGORIES.map((c) => { const v = cv.confusion[r][c]; const a = v / rowTotal; return <td key={c} className="h-7 w-10 text-center" style={{ background: r === c ? `rgba(29,84,196,${a})` : `rgba(209,75,63,${a})`, color: a > 0.5 ? '#fff' : '#3a4a61' }}>{v}</td>; })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <input className={`${inputCls} mt-4`} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={t('ml.tryPh')} />
          {pred.length > 0 && (
            <ul className="mt-3 space-y-1.5">
              {pred.map((p) => <li key={p.label} className="flex items-center gap-2 text-sm"><span className="w-28 text-ink-600">{t(`cat.${p.label}`)}</span><div className="h-2 flex-1 rounded-full bg-ink-100"><div className="h-2 rounded-full bg-violet-500" style={{ width: `${p.p * 100}%` }} /></div><span className="w-10 text-right text-ink-500">{Math.round(p.p * 100)}%</span></li>)}
            </ul>
          )}
        </Card>

        {/* Recall model */}
        <Card className="p-5">
          <div className="flex items-center gap-2"><Brain className="h-5 w-5 text-gold-500" /><h2 className="font-semibold text-ink-900">{t('ml.recall')}</h2></div>
          <p className="mt-1 text-sm text-ink-500">{t('ml.recallText')}</p>
          <div className="mt-4 flex flex-wrap gap-2 text-sm"><Badge color="gold">{t('ml.reviews')}: {reviews.length}</Badge><Badge>SGD · log-loss · L2</Badge></div>
          <table className="mt-4 w-full text-sm">
            <thead><tr className="text-left text-xs text-ink-400"><th className="py-1">{t('ml.feature')}</th><th>{t('ml.prior')}</th><th>{t('ml.learned')}</th></tr></thead>
            <tbody>{featNames.map((f, i) => <tr key={f} className="border-t border-ink-50"><td className="py-1.5 font-mono text-xs text-ink-700">{f}</td><td className="text-ink-500">{PRIOR_WEIGHTS[i].toFixed(2)}</td><td className="font-semibold text-ink-900">{recallModel.w[i].toFixed(2)}</td></tr>)}</tbody>
          </table>
          {lossPts ? (
            <div className="mt-4"><p className="text-xs text-ink-400">{t('ml.loss')}</p><svg viewBox="0 0 300 100" className="mt-1 h-24 w-full rounded bg-ink-50"><polyline points={lossPts} fill="none" stroke="#c99a36" strokeWidth="2" /></svg></div>
          ) : <p className="mt-4 text-xs text-ink-400">{t('ml.needReviews')}</p>}
          <div className="mt-4">
            <p className="text-xs text-ink-400">{t('ml.calibration')}</p>
            <div className="mt-2 grid grid-cols-4 gap-2 text-center text-xs">
              {calib.map((c) => <div key={c.lo} className="rounded-lg bg-ink-50 p-2"><p className="text-ink-400">{Math.round(c.lo * 100)}–{Math.min(100, Math.round(c.hi * 100))}%</p><p className="mt-1 text-sm font-semibold text-ink-900">{c.actual == null ? '—' : `${Math.round(c.actual * 100)}%`}</p><p className="text-ink-400">n={c.n}</p></div>)}
            </div>
          </div>
        </Card>

        {/* Semantic search */}
        <Card className="p-5">
          <div className="flex items-center gap-2"><Search className="h-5 w-5 text-brand-600" /><h2 className="font-semibold text-ink-900">{t('ml.search')}</h2></div>
          <p className="mt-1 text-sm text-ink-500">{t('ml.searchText')}</p>
          <ul className="mt-4 space-y-1.5 text-sm text-ink-700">
            <li className="flex justify-between"><span>{t('ml.engine')}</span><Badge color={aiMode() === 'offline' ? 'gold' : 'green'}>{aiMode() === 'offline' ? 'TF-IDF (offline)' : 'Gemini embedding (768d) + TF-IDF'}</Badge></li>
            <li className="flex justify-between"><span>{t('ml.embedded')}</span><span>{embedded} / {notes.length}</span></li>
            <li className="flex justify-between"><span>MIN_SIMILARITY</span><span>{LIMITS.MIN_SIMILARITY_CHAT} chat / {LIMITS.MIN_SIMILARITY_SEARCH} search</span></li>
            <li className="flex justify-between"><span>MATCH_COUNT</span><span>{LIMITS.MATCH_COUNT_CHAT} chat / {LIMITS.MATCH_COUNT_SEARCH} search</span></li>
            <li className="flex justify-between"><span>MAX_HISTORY_TURNS</span><span>{LIMITS.MAX_HISTORY_TURNS}</span></li>
          </ul>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2"><Network className="h-5 w-5 text-emerald-600" /><h2 className="font-semibold text-ink-900">{t('ml.pipeline')}</h2></div>
          <ol className="mt-3 space-y-2 text-sm text-ink-700">
            {[['STT', 'Gemini audio → text · Web Speech API (fallback)', Sparkles], ['NLP', 'Gemini JSON: title, summary, tags, skills, flashcards', Sparkles], ['ML', 'Naive Bayes category · TF-IDF · K-means clusters', Cpu], ['RAG', 'Top-5 cosine retrieval → grounded answer with citations', Sparkles], ['ML', 'Logistic regression recall model + SM-2 scheduling', Cpu], ['Career', 'Skill vector × vacancy requirements → match %', Cpu]].map(([a, b, I], i) => (
              <li key={i} className="flex items-start gap-2"><I className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" /><span><b>{a}</b> — {b}</span></li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
