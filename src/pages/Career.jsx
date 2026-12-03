import { useMemo, useState } from 'react';
import { Briefcase, MapPin, Wallet, CheckCircle2, XCircle, Sparkles, Share2, Check, Send } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Modal, Spinner, Segmented } from '../components/ui';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { skillProfile, matchVacancies } from '../ml/skills';
import { interviewPrep } from '../lib/ai';
import ApplyModal from '../components/ApplyModal';
import { useHub } from '../context/HubContext';

export default function Career() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { notes, cards } = useData();
  const profile = useMemo(() => skillProfile(notes, cards), [notes, cards]);
  const matches = useMemo(() => matchVacancies(profile), [profile]);
  const [filter, setFilter] = useState('all');
  const [prep, setPrep] = useState(null);
  const [applyTo, setApplyTo] = useState(null);
  const { myApplications } = useHub();
  const applied = new Set(myApplications.map((a) => a.targetId));
  const [prepData, setPrepData] = useState(null);
  const [prepErr, setPrepErr] = useState('');
  const shareKey = `uzedex.${user?.uid}.shared`;
  const [shared, setShared] = useState(() => localStorage.getItem(shareKey) === '1');

  const skills = Object.entries(profile).sort((a, b) => b[1] - a[1]);
  const shown = matches.filter((m) => filter === 'all' || m.vacancy.type === filter);

  const openPrep = async (m) => {
    setPrep(m); setPrepData(null); setPrepErr('');
    try {
      const relevant = notes.filter((n) => (n.skills || []).some((s) => m.vacancy.skills.includes(s)));
      setPrepData(await interviewPrep(m.vacancy, relevant.length ? relevant : notes, m.missing, lang));
    } catch (e) { console.error(e); setPrepErr(t('common.error')); }
  };

  const toggleShare = () => { const v = !shared; setShared(v); localStorage.setItem(shareKey, v ? '1' : '0'); };

  return (
    <div>
      <PageHeader title={t('career.title')} subtitle={t('career.subtitle')} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-semibold text-ink-900">{t('career.profile')}</h2>
            <p className="mt-1 text-xs text-ink-500">{t('career.profileHint')}</p>
            {skills.length === 0 ? <p className="mt-4 text-sm text-ink-500">{t('dash.noSkills')}</p> : (
              <ul className="mt-4 space-y-3">
                {skills.map(([s, v]) => (
                  <li key={s}>
                    <div className="flex justify-between text-sm"><span className="font-medium text-ink-800">{s}</span><span className="text-ink-500">{v >= 0.7 ? t('career.lvl.strong') : v >= 0.4 ? t('career.lvl.mid') : t('career.lvl.basic')}</span></div>
                    <div className="mt-1 h-1.5 rounded-full bg-ink-100"><div className={`h-1.5 rounded-full ${v >= 0.7 ? 'bg-emerald-600' : v >= 0.4 ? 'bg-brand-600' : 'bg-gold-400'}`} style={{ width: `${v * 100}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-5">
            <div className="flex items-start gap-3">
              <Share2 className="mt-0.5 h-5 w-5 text-brand-600" />
              <div>
                <p className="font-semibold text-ink-900">{t('career.share')}</p>
                <p className="mt-1 text-sm text-ink-500">{t('career.shareText')}</p>
                <Button variant={shared ? 'outline' : 'primary'} size="sm" className="mt-3" onClick={toggleShare}>{shared ? <><Check className="h-4 w-4" />{t('career.shared')}</> : t('career.shareBtn')}</Button>
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-semibold text-ink-900">{t('career.vacancies')}</h2>
            <Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: t('common.all') }, { value: 'intern', label: t('career.intern') }, { value: 'full', label: t('career.full') }, { value: 'part', label: t('career.part') }]} />
          </div>
          <div className="space-y-3">
            {shown.map((m) => {
              const pct = Math.round(m.score * 100);
              return (
                <Card key={m.vacancy.id} className="p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink-900">{m.vacancy.title}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
                        <span className="flex items-center gap-1"><Briefcase className="h-3.5 w-3.5" />{m.vacancy.company}</span>
                        <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{m.vacancy.city}</span>
                        <span className="flex items-center gap-1"><Wallet className="h-3.5 w-3.5" />{m.vacancy.salary} {t('career.sum')}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-center">
                      <div className={`flex h-14 w-14 items-center justify-center rounded-full border-4 text-sm font-bold ${pct >= 60 ? 'border-emerald-500 text-emerald-700' : pct >= 30 ? 'border-brand-400 text-brand-700' : 'border-ink-200 text-ink-500'}`}>{pct}%</div>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {m.matched.map((s) => <Badge key={s} color="green"><CheckCircle2 className="h-3 w-3" />{s}</Badge>)}
                    {m.missing.map((s) => <Badge key={s} color="ink"><XCircle className="h-3 w-3 text-ink-400" />{s}</Badge>)}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" variant="brand" onClick={() => openPrep(m)}><Sparkles className="h-4 w-4" />{t('career.prep')}</Button>
                    {applied.has(m.vacancy.id) ? <Badge color="green" className="self-center">{t('cv.sent')}</Badge> : <Button size="sm" variant="outline" onClick={() => setApplyTo({ kind: 'vacancy', id: m.vacancy.id, title: m.vacancy.title, org: m.vacancy.company, skills: m.vacancy.skills })}><Send className="h-4 w-4" />{t('career.applyAI')}</Button>}
                  </div>
                </Card>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-ink-400">{t('career.demoNote')}</p>
        </div>
      </div>

      {applyTo && <ApplyModal target={applyTo} onClose={() => setApplyTo(null)} />}
      <Modal open={!!prep} onClose={() => setPrep(null)} title={prep ? `${t('career.prep')}: ${prep.vacancy.title}` : ''} wide>
        {!prepData && !prepErr && <div className="flex items-center gap-3 py-8 text-ink-500"><Spinner />{t('career.generating')}</div>}
        {prepErr && <p className="text-red-600">{prepErr}</p>}
        {prepData && (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-ink-900">{t('career.questions')}</h3>
              <ol className="mt-3 space-y-3">
                {(prepData.questions || []).map((q, i) => (
                  <li key={i} className="rounded-lg border border-ink-100 p-3">
                    <p className="font-medium text-ink-900">{i + 1}. {q.q}</p>
                    {q.hint && <p className="mt-1 text-sm text-ink-500">💡 {q.hint}</p>}
                  </li>
                ))}
              </ol>
            </div>
            {(prepData.plan || []).length > 0 && (
              <div>
                <h3 className="font-semibold text-ink-900">{t('career.plan')}</h3>
                <ul className="mt-3 space-y-2">{prepData.plan.map((p, i) => <li key={i} className="flex gap-2 text-sm"><Badge color="gold">{p.skill}</Badge><span className="text-ink-700">{p.step}</span></li>)}</ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
