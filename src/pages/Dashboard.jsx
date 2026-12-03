import { Link } from 'react-router-dom';
import { Library, Layers, Flame, Target, Mic, MessagesSquare, ArrowRight, Briefcase, Sparkles } from 'lucide-react';
import { useMemo } from 'react';
import { Card, PageHeader, Stat, Badge, Button, Empty, CAT_COLOR } from '../components/ui';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { skillProfile, matchVacancies } from '../ml/skills';

export default function Dashboard() {
  const { t, fmtDate, fmtWeekday } = useI18n();
  const { user } = useAuth();
  const { notes, cards, stats, loadDemo, loading } = useData();
  const profile = useMemo(() => skillProfile(notes, cards), [notes, cards]);
  const topJob = useMemo(() => matchVacancies(profile)[0], [profile]);
  const topSkills = Object.entries(profile).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxDay = Math.max(1, ...stats.week.map((d) => d.notes + d.reviews));
  const hour = new Date().getHours();
  const greet = hour < 12 ? t('dash.morning') : hour < 18 ? t('dash.afternoon') : t('dash.evening');

  return (
    <div>
      <PageHeader title={`${greet}, ${(user?.displayName || t('common.student')).split(' ')[0]}`} subtitle={t('dash.subtitle')}
        action={<Link to="/app/lecture"><Button variant="brand"><Mic className="h-4 w-4" />{t('dash.startLecture')}</Button></Link>} />

      {!loading && notes.length === 0 && (
        <Card className="mb-6 flex flex-col gap-4 border-brand-100 bg-brand-50/50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="font-semibold text-ink-900">{t('dash.emptyTitle')}</p><p className="text-sm text-ink-600">{t('dash.emptyText')}</p></div>
          <Button variant="outline" onClick={loadDemo}><Sparkles className="h-4 w-4" />{t('settings.loadDemo')}</Button>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Library} label={t('dash.notes')} value={notes.length} tone="brand" />
        <Stat icon={Layers} label={t('dash.due')} value={stats.due.length} tone="gold" />
        <Stat icon={Flame} label={t('dash.streak')} value={`${stats.streak} ${t('common.days')}`} tone="ink" />
        <Stat icon={Target} label={t('dash.retention')} value={stats.retention == null ? '—' : `${Math.round(stats.retention * 100)}%`} tone="green" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="font-semibold text-ink-900">{t('dash.activity')}</h2>
          <div className="mt-4 flex items-end gap-2 sm:gap-4">
            {stats.week.map((d, i) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1.5">
                <div className="flex h-36 w-full max-w-[44px] flex-col justify-end gap-0.5 rounded-md bg-ink-50">
                  {d.reviews > 0 && <div className="w-full rounded-t-md bg-gold-400" style={{ height: `${(d.reviews / maxDay) * 136}px` }} title={`${d.reviews}`} />}
                  {d.notes > 0 && <div className={`w-full bg-ink-800 ${d.reviews ? '' : 'rounded-t-md'} rounded-b-md`} style={{ height: `${(d.notes / maxDay) * 136}px` }} title={`${d.notes}`} />}
                </div>
                <span className="text-[11px] text-ink-400">{fmtWeekday(d.day)}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-4 text-xs text-ink-500">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-ink-800" />{t('dash.newNotes')}</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-gold-400" />{t('dash.reviews')}</span>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold text-ink-900">{t('dash.skills')}</h2>
          {topSkills.length === 0 ? <p className="mt-3 text-sm text-ink-500">{t('dash.noSkills')}</p> : (
            <ul className="mt-4 space-y-3">
              {topSkills.map(([s, v]) => (
                <li key={s}>
                  <div className="flex justify-between text-sm"><span className="font-medium text-ink-800">{s}</span><span className="text-ink-500">{Math.round(v * 100)}%</span></div>
                  <div className="mt-1 h-1.5 rounded-full bg-ink-100"><div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${v * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <div className="flex items-center justify-between"><h2 className="font-semibold text-ink-900">{t('dash.recent')}</h2><Link to="/app/notes" className="text-sm font-medium text-brand-600 hover:underline">{t('common.all')}</Link></div>
          {notes.length === 0 ? <div className="mt-4"><Empty icon={Library} title={t('notes.empty')} /></div> : (
            <ul className="mt-3 divide-y divide-ink-100">
              {notes.slice(0, 5).map((n) => (
                <li key={n.id} className="py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="truncate font-medium text-ink-900">{n.title}</p><p className="line-clamp-1 text-sm text-ink-500">{n.summary}</p></div>
                    <div className="flex shrink-0 flex-col items-end gap-1"><Badge color={CAT_COLOR[n.category]}>{t(`cat.${n.category}`)}</Badge><span className="text-xs text-ink-400">{fmtDate(n.createdAt, { day: 'numeric', month: 'short' })}</span></div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2 text-ink-900"><Layers className="h-5 w-5 text-gold-500" /><h2 className="font-semibold">{t('dash.reviewToday')}</h2></div>
            <p className="mt-2 text-sm text-ink-500">{t('dash.reviewText', { n: stats.due.length })}</p>
            <Link to="/app/flashcards"><Button variant="gold" className="mt-4 w-full" disabled={!stats.due.length}>{t('dash.startReview')}<ArrowRight className="h-4 w-4" /></Button></Link>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-2 text-ink-900"><MessagesSquare className="h-5 w-5 text-brand-600" /><h2 className="font-semibold">{t('dash.askTitle')}</h2></div>
            <p className="mt-2 text-sm text-ink-500">{t('dash.askText')}</p>
            <Link to="/app/chat"><Button variant="outline" className="mt-4 w-full">{t('nav.chat')}</Button></Link>
          </Card>
          {topJob && topJob.score > 0 && (
            <Card className="p-5">
              <div className="flex items-center gap-2 text-ink-900"><Briefcase className="h-5 w-5 text-emerald-600" /><h2 className="font-semibold">{t('dash.topJob')}</h2></div>
              <p className="mt-2 font-medium text-ink-800">{topJob.vacancy.title}</p>
              <p className="text-sm text-ink-500">{topJob.vacancy.company} · {Math.round(topJob.score * 100)}% {t('career.match')}</p>
              <Link to="/app/career" className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline">{t('dash.seeCareer')}</Link>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
