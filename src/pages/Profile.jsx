import { useEffect, useState } from 'react';
import { Plus, Trash2, Printer, Save, Sparkles, Crown, MapPin, Link2, Briefcase, GraduationCap, FolderGit2, Check } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Field, inputCls, Empty } from '../components/ui';
import ApplyModal, { useVerifiedSkills, ScoreRing } from '../components/ApplyModal';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useHub } from '../context/HubContext';
import { cvCompleteness } from '../lib/cv';
import { offlineCvScore } from '../lib/ai';
import { buildCvText } from '../lib/cv';
import { VACANCIES } from '../data/vacancies';
import { FREE_LIMITS } from '../lib/commerce';

const STATUSES = ['sent', 'review', 'interview', 'offer', 'rejected'];
const STATUS_COLOR = { sent: 'ink', review: 'brand', interview: 'violet', offer: 'green', rejected: 'red' };

export function ApplicationsList() {
  const { t, tr, fmtDate } = useI18n();
  const { myApplications } = useHub();
  if (!myApplications.length) return <Empty title={t('apps.empty')} text={t('apps.emptyText')} />;
  return (
    <Card className="divide-y divide-ink-100">
      {myApplications.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center gap-3 p-4">
          <ScoreRing score={a.score} size="h-12 w-12 text-xs" />
          <div className="min-w-0 flex-1"><p className="truncate font-medium text-ink-900">{tr(a.title)}</p><p className="text-sm text-ink-500">{a.orgName} · {fmtDate(a.ts, { day: 'numeric', month: 'short' })}</p></div>
          <div className="flex gap-1">{STATUSES.filter((s) => s !== 'rejected' || a.status === 'rejected').map((s) => <span key={s} className={`h-1.5 w-6 rounded-full ${STATUSES.indexOf(s) <= STATUSES.indexOf(a.status) ? (a.status === 'rejected' ? 'bg-red-400' : 'bg-emerald-500') : 'bg-ink-100'}`} />)}</div>
          <Badge color={STATUS_COLOR[a.status]}>{t(`apps.st.${a.status}`)}</Badge>
        </div>
      ))}
    </Card>
  );
}

function ListEditor({ label, icon: Icon, items, onChange, fields }) {
  const { t } = useI18n();
  const set = (i, k, v) => onChange(items.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div>
      <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ink-900"><Icon className="h-4 w-4 text-ink-400" />{label}</p>
      <div className="space-y-2">
        {items.map((it, i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-ink-100 p-3 sm:grid-cols-[1fr_1fr_auto]">
            {fields.map((f) => f === 'desc'
              ? <textarea key={f} rows={2} className={`${inputCls} sm:col-span-2`} placeholder={t(`profile.f.${f}`)} value={it[f] || ''} onChange={(e) => set(i, f, e.target.value)} />
              : <input key={f} className={inputCls} placeholder={t(`profile.f.${f}`)} value={it[f] || ''} onChange={(e) => set(i, f, e.target.value)} />)}
            <button onClick={() => onChange(items.filter((_, j) => j !== i))} className="self-start rounded-lg p-2 text-ink-400 hover:bg-red-50 hover:text-red-600" aria-label="remove"><Trash2 className="h-4 w-4" /></button>
          </div>
        ))}
      </div>
      <Button size="sm" variant="ghost" className="mt-2" onClick={() => onChange([...items, {}])}><Plus className="h-4 w-4" />{t('profile.add')}</Button>
    </div>
  );
}

export default function Profile() {
  const { t } = useI18n();
  const { user } = useAuth();
  const { profile, saveProfile, isPro, canAnalyze, analysesThisMonth } = useHub();
  const skills = useVerifiedSkills();
  const [p, setP] = useState(profile);
  const [saved, setSaved] = useState(false);
  const [target, setTarget] = useState(null);
  useEffect(() => setP(profile), [profile]);
  const up = (k, v) => { setP({ ...p, [k]: v }); setSaved(false); };
  const save = async () => { await saveProfile(p); setSaved(true); };
  const pct = cvCompleteness(p);
  const cvText = buildCvText(p, user, skills);
  const quick = VACANCIES.map((v) => ({ v, s: offlineCvScore(cvText, skills, v) })).sort((a, b) => b.s - a.s).slice(0, 5);

  return (
    <div>
      <PageHeader title={t('profile.title')} subtitle={t('profile.subtitle')}
        action={<div className="flex gap-2 print:hidden"><Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" />{t('profile.print')}</Button><Button onClick={save}>{saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}{saved ? t('profile.saved') : t('common.save')}</Button></div>} />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="min-w-0 space-y-4 lg:col-span-3 print:hidden">
          <Card className="space-y-4 p-5">
            <div className="flex items-center justify-between"><p className="font-semibold text-ink-900">{t('profile.main')}</p><span className="text-sm text-ink-500">{t('profile.complete', { pct })}</span></div>
            <div className="h-1.5 rounded-full bg-ink-100"><div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${pct}%` }} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('profile.headline')}><input className={inputCls} value={p.headline} onChange={(e) => up('headline', e.target.value)} placeholder={t('profile.headlinePh')} /></Field>
              <Field label={t('profile.city')}><input className={inputCls} value={p.city} onChange={(e) => up('city', e.target.value)} placeholder="Toshkent" /></Field>
            </div>
            <Field label={t('profile.about')}><textarea rows={3} className={inputCls} value={p.about} onChange={(e) => up('about', e.target.value)} placeholder={t('profile.aboutPh')} /></Field>
            <Field label={t('profile.links')}><input className={inputCls} value={p.links} onChange={(e) => up('links', e.target.value)} placeholder="github.com/..., behance.net/..., t.me/..." /></Field>
            <Field label={t('profile.extraSkills')}><input className={inputCls} value={(p.extraSkills || []).join(', ')} onChange={(e) => up('extraSkills', e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} placeholder="Python, Figma, English" /></Field>
          </Card>
          <Card className="space-y-5 p-5">
            <ListEditor label={t('profile.education')} icon={GraduationCap} items={p.education || []} onChange={(v) => up('education', v)} fields={['title', 'place', 'years']} />
            <ListEditor label={t('profile.experience')} icon={Briefcase} items={p.experience || []} onChange={(v) => up('experience', v)} fields={['title', 'place', 'years', 'desc']} />
            <ListEditor label={t('profile.portfolio')} icon={FolderGit2} items={p.projects || []} onChange={(v) => up('projects', v)} fields={['title', 'link', 'desc']} />
          </Card>
        </div>

        <div className="min-w-0 space-y-4 lg:col-span-2">
          {/* CV preview (also the print layout) */}
          <Card className="p-6 print:border-0 print:shadow-none">
            <p className="font-serif text-2xl font-bold text-ink-900">{user?.displayName || user?.email}</p>
            <p className="text-ink-600">{p.headline || '—'}</p>
            <p className="mt-1 flex flex-wrap gap-x-3 break-all text-xs text-ink-500">{p.city && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{p.city}</span>}<span>{user?.email}</span>{p.links && <span className="flex items-center gap-1"><Link2 className="h-3 w-3" />{p.links}</span>}</p>
            {p.about && <p className="mt-3 text-sm text-ink-700">{p.about}</p>}
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-ink-400">{t('profile.verified')}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">{skills.length ? skills.map((s) => <Badge key={s} color="green">{s}</Badge>) : <span className="text-sm text-ink-400">—</span>}</div>
            {[['education', GraduationCap], ['experience', Briefcase], ['projects', FolderGit2]].map(([k, I]) => (p[k] || []).length > 0 && (
              <div key={k} className="mt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{t(`profile.${k === 'projects' ? 'portfolio' : k}`)}</p>
                <ul className="mt-1 space-y-1.5">{p[k].map((x, i) => <li key={i} className="text-sm"><span className="font-medium text-ink-900"><I className="mr-1 inline h-3.5 w-3.5 text-ink-400" />{x.title}</span>{x.place && <span className="text-ink-500"> · {x.place}</span>}{x.years && <span className="text-ink-400"> · {x.years}</span>}{x.link && <span className="text-brand-600"> · {x.link}</span>}{x.desc && <p className="text-ink-600">{x.desc}</p>}</li>)}</ul>
              </div>
            ))}
            {isPro && <Badge color="gold" className="mt-4"><Crown className="h-3 w-3" />Pro</Badge>}
          </Card>

          <Card className="p-5 print:hidden">
            <p className="flex items-center gap-1.5 font-semibold text-ink-900"><Sparkles className="h-4 w-4 text-brand-600" />{t('profile.aiTitle')}</p>
            <p className="mt-1 text-sm text-ink-500">{t('profile.aiText')}</p>
            <p className="mt-1 text-xs text-ink-400">{isPro ? t('profile.unlimited') : t('profile.left', { n: Math.max(0, FREE_LIMITS.cvAnalyses - analysesThisMonth) })}</p>
            <ul className="mt-3 divide-y divide-ink-100">
              {quick.map(({ v, s }) => (
                <li key={v.id} className="flex items-center gap-3 py-2.5">
                  <span className={`w-11 text-right text-sm font-bold ${s >= 60 ? 'text-emerald-700' : s >= 35 ? 'text-brand-700' : 'text-ink-400'}`}>{s}%</span>
                  <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink-900">{v.title}</p><p className="text-xs text-ink-500">{v.company}</p></div>
                  <Button size="sm" variant="outline" disabled={!canAnalyze} onClick={async () => { await saveProfile(p); setTarget({ kind: 'vacancy', id: v.id, title: v.title, org: v.company, skills: v.skills }); }}>{t('profile.analyze')}</Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <div className="mt-8 print:hidden"><h2 className="mb-3 font-semibold text-ink-900">{t('apps.title')}</h2><ApplicationsList /></div>
      {target && <ApplyModal target={target} onClose={() => setTarget(null)} />}
    </div>
  );
}
