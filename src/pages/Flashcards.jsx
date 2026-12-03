import { useMemo, useState } from 'react';
import { Layers, RotateCcw, Brain, Trophy } from 'lucide-react';
import { Button, Card, PageHeader, Empty, Badge, Segmented } from '../components/ui';
import { useI18n } from '../i18n';
import { useData } from '../context/DataContext';

export default function Flashcards() {
  const { t } = useI18n();
  const { cards, notes, recallModel, reviewCard, stats } = useData();
  const [view, setView] = useState('review');
  const [flipped, setFlipped] = useState(false);
  const [session, setSession] = useState({ done: 0, good: 0 });
  const noteTitle = useMemo(() => Object.fromEntries(notes.map((n) => [n.id, n.title])), [notes]);

  // Queue: due cards ordered by ML-predicted recall probability (most at-risk first).
  const queue = useMemo(() => stats.due.map((c) => ({ c, p: recallModel.predict(c) })).sort((a, b) => a.p - b.p), [stats.due, recallModel]);
  const current = queue[0];

  const grade = async (g) => {
    await reviewCard(current.c, g);
    setFlipped(false);
    setSession((s) => ({ done: s.done + 1, good: s.good + (g >= 3 ? 1 : 0) }));
  };

  const all = useMemo(() => cards.map((c) => ({ c, p: recallModel.predict(c) })).sort((a, b) => a.p - b.p), [cards, recallModel]);
  const riskColor = (p) => (p < 0.5 ? 'red' : p < 0.8 ? 'gold' : 'green');

  return (
    <div>
      <PageHeader title={t('fc.title')} subtitle={t('fc.subtitle')}
        action={<Segmented value={view} onChange={setView} options={[{ value: 'review', label: t('fc.review') }, { value: 'all', label: t('fc.all', { n: cards.length }) }]} />} />

      {view === 'review' && (
        <div className="mx-auto max-w-2xl">
          <div className="mb-4 flex items-center justify-between text-sm text-ink-500">
            <span>{t('fc.left', { n: queue.length })}</span>
            {session.done > 0 && <span>{t('fc.session', { done: session.done, pct: Math.round((session.good / session.done) * 100) })}</span>}
          </div>
          {!current ? (
            <Empty icon={session.done ? Trophy : Layers} title={session.done ? t('fc.doneTitle') : t('fc.noneTitle')} text={session.done ? t('fc.doneText') : t('fc.noneText')} />
          ) : (
            <>
              <div className={`flip ${flipped ? 'flipped' : ''} cursor-pointer`} onClick={() => setFlipped(!flipped)}>
                <div className="flip-inner min-h-[260px]">
                  <Card className="flip-face flex min-h-[260px] flex-col p-6 sm:p-8">
                    <div className="flex items-center justify-between text-xs text-ink-400"><span className="truncate">{noteTitle[current.c.noteId]}</span><Badge color={riskColor(current.p)}><Brain className="h-3 w-3" />{t('fc.recall')} {Math.round(current.p * 100)}%</Badge></div>
                    <p className="my-auto py-6 text-center font-serif text-xl font-bold leading-snug text-ink-900 sm:text-2xl">{current.c.q}</p>
                    <p className="text-center text-xs text-ink-400">{t('fc.tap')}</p>
                  </Card>
                  <Card className="flip-face flip-back flex min-h-[260px] flex-col border-brand-100 bg-brand-50/40 p-6 sm:p-8">
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{t('fc.answer')}</p>
                    <p className="my-auto py-6 text-center text-xl font-semibold text-ink-900">{current.c.a}</p>
                  </Card>
                </div>
              </div>
              {flipped ? (
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Button variant="danger" onClick={() => grade(1)}>{t('fc.again')}</Button>
                  <Button variant="outline" onClick={() => grade(3)}>{t('fc.hard')}</Button>
                  <Button variant="brand" onClick={() => grade(4)}>{t('fc.good')}</Button>
                  <Button variant="gold" onClick={() => grade(5)}>{t('fc.easy')}</Button>
                </div>
              ) : (
                <Button size="lg" className="mt-4 w-full" onClick={() => setFlipped(true)}><RotateCcw className="h-4 w-4" />{t('fc.show')}</Button>
              )}
              <p className="mt-3 text-center text-xs text-ink-400">{t('fc.mlNote')}</p>
            </>
          )}
        </div>
      )}

      {view === 'all' && (
        cards.length === 0 ? <Empty icon={Layers} title={t('fc.noneTitle')} text={t('fc.noneText')} /> : (
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead><tr className="border-b border-ink-100 text-left text-xs uppercase tracking-wide text-ink-400"><th className="p-3">{t('fc.question')}</th><th className="p-3">{t('fc.answer')}</th><th className="p-3">{t('fc.recall')}</th><th className="p-3">{t('fc.next')}</th></tr></thead>
              <tbody>
                {all.map(({ c, p }) => (
                  <tr key={c.id} className="border-b border-ink-50">
                    <td className="max-w-xs p-3 text-ink-800">{c.q}</td>
                    <td className="max-w-xs p-3 text-ink-600">{c.a}</td>
                    <td className="p-3"><Badge color={riskColor(p)}>{Math.round(p * 100)}%</Badge></td>
                    <td className="whitespace-nowrap p-3 text-ink-500">{c.due <= Date.now() ? t('fc.now') : t('fc.inDays', { n: Math.max(1, Math.round((c.due - Date.now()) / 86400000)) })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )
      )}
    </div>
  );
}
