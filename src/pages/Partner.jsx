import { useMemo, useState } from 'react';
import { Building2, Calculator, Users, PlusCircle, TrendingUp, Check, Crown } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Segmented, Field, inputCls, Stat } from '../components/ui';
import { ScoreRing } from '../components/ApplyModal';
import { useI18n } from '../i18n';
import { useHub } from '../context/HubContext';
import { useAuth } from '../context/AuthContext';
import { CONTRACT_TIERS, EVENT_COMMISSION, LESSON_COMMISSION, split, fmtSum } from '../lib/commerce';
import { SKILLS } from '../data/skills';

const STATUSES = ['sent', 'review', 'interview', 'offer', 'rejected'];

export default function Partner() {
  const { t, tr, fmtDate } = useI18n();
  const { profile, saveProfile, catalog, applications: allApps, setApplicationStatus, postListing, payments } = useHub();
  const { user } = useAuth();
  // HR users see only candidates for their own organisation; staff see all.
  const myOrg = user?.role === 'hr' ? catalog.orgs.find((o) => o.id === user.orgId) : null;
  const applications = myOrg ? allApps.filter((a) => a.orgId === myOrg.id || a.orgName === myOrg.name) : allApps;
  const [tab, setTab] = useState('overview');
  const tier = profile.orgTier || 'standard';
  const rate = CONTRACT_TIERS.find((x) => x.id === tier).rate;
  const [calc, setCalc] = useState({ hires: 3, salary: 6000000, tickets: 100, price: 30000 });
  const [form, setForm] = useState({ kind: 'internships', title: '', orgName: '', paid: true, stipend: 2500000, months: 3, seats: 5, price: 0, capacity: 100, city: 'Toshkent', type: 'hiring', skills: [] });
  const [posted, setPosted] = useState('');

  // Platform revenue: events 10% of tickets, contracts by tier, mentor lessons, Pro subscriptions.
  const revenue = useMemo(() => {
    const ev = catalog.events.reduce((a, e) => a + e.registered * e.price * EVENT_COMMISSION, 0);
    const ls = catalog.lessons.reduce((a, l) => a + l.enrolled * l.price * LESSON_COMMISSION, 0);
    const own = payments.reduce((a, p) => a + p.fee, 0);
    return { ev, ls, own };
  }, [catalog, payments]);

  const contract = split(calc.hires * calc.salary, rate);
  const eventSplit = split(calc.tickets * calc.price, EVENT_COMMISSION);
  const cands = [...applications].sort((a, b) => (b.pro - a.pro) || b.score - a.score);

  const post = async (e) => {
    e.preventDefault();
    const base = { title: form.title, orgName: form.orgName || myOrg?.name || 'My Company', orgId: myOrg?.id || null, skills: form.skills };
    if (form.kind === 'internships') await postListing('internships', { ...base, paid: form.paid, stipend: form.paid ? Number(form.stipend) : 0, months: Number(form.months), seats: Number(form.seats), applicants: 0, format: 'office', deadline: Date.now() + 14 * 864e5, hire: true });
    else await postListing('events', { ...base, type: form.type, price: Number(form.price), capacity: Number(form.capacity), registered: 0, city: form.city, start: Date.now() + 7 * 864e5 });
    setPosted(form.kind); setForm({ ...form, title: '' });
  };

  return (
    <div>
      <PageHeader title={t('partner.title')} subtitle={t('partner.subtitle')}
        action={<Segmented value={tab} onChange={setTab} options={[{ value: 'overview', label: t('partner.overview') }, { value: 'candidates', label: t('partner.candidates', { n: applications.length }) }, { value: 'post', label: t('partner.post') }]} />} />

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={TrendingUp} tone="green" label={t('partner.revEvents')} value={fmtSum(revenue.ev)} hint={t('partner.revEventsHint', { pct: EVENT_COMMISSION * 100 })} />
            <Stat icon={TrendingUp} tone="brand" label={t('partner.revLessons')} value={fmtSum(revenue.ls)} hint={t('partner.revLessonsHint', { pct: LESSON_COMMISSION * 100 })} />
            <Stat icon={Users} tone="gold" label={t('partner.apps')} value={applications.length} />
            <Stat icon={TrendingUp} tone="ink" label={t('partner.revOwn')} value={fmtSum(revenue.own)} hint={t('partner.revOwnHint')} />
          </div>

          <div>
            <h2 className="mb-3 font-semibold text-ink-900">{t('partner.tiers')}</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {CONTRACT_TIERS.map((tr_) => (
                <Card key={tr_.id} className={`p-5 ${tier === tr_.id ? 'border-2 border-ink-900' : ''}`}>
                  <div className="flex items-center justify-between"><p className="font-semibold capitalize text-ink-900">{t(`partner.tier.${tr_.id}`)}</p>{tr_.id === 'premium' && <Crown className="h-4 w-4 text-gold-500" />}</div>
                  <p className="mt-2 text-3xl font-bold text-ink-900">{tr_.rate * 100}%</p>
                  <p className="text-xs text-ink-500">{t('partner.ofContract')}</p>
                  <ul className="mt-3 space-y-1.5 text-sm text-ink-700">{t(`partner.tier.${tr_.id}.f`).split('|').map((f) => <li key={f} className="flex gap-1.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{f}</li>)}</ul>
                  <Button size="sm" variant={tier === tr_.id ? 'outline' : 'primary'} className="mt-4 w-full" disabled={tier === tr_.id} onClick={() => saveProfile({ orgTier: tr_.id })}>{tier === tr_.id ? t('partner.selected') : t('partner.choose')}</Button>
                </Card>
              ))}
            </div>
          </div>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold text-ink-900"><Calculator className="h-4 w-4" />{t('partner.calc')}</h2>
            <div className="mt-4 grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <p className="text-sm font-medium text-ink-700">{t('partner.calcContract', { pct: rate * 100 })}</p>
                <div className="grid grid-cols-2 gap-3"><Field label={t('partner.hires')}><input type="number" min="1" className={inputCls} value={calc.hires} onChange={(e) => setCalc({ ...calc, hires: +e.target.value })} /></Field><Field label={t('partner.salary')}><input type="number" step="100000" className={inputCls} value={calc.salary} onChange={(e) => setCalc({ ...calc, salary: +e.target.value })} /></Field></div>
                <div className="rounded-lg bg-ink-50 p-3 text-sm"><p className="flex justify-between"><span>{t('partner.contractValue')}</span><b>{fmtSum(contract.gross)}</b></p><p className="flex justify-between text-emerald-700"><span>{t('partner.platformFee')}</span><b>{fmtSum(contract.fee)}</b></p></div>
              </div>
              <div className="space-y-3">
                <p className="text-sm font-medium text-ink-700">{t('partner.calcEvent', { pct: EVENT_COMMISSION * 100 })}</p>
                <div className="grid grid-cols-2 gap-3"><Field label={t('partner.tickets')}><input type="number" min="0" className={inputCls} value={calc.tickets} onChange={(e) => setCalc({ ...calc, tickets: +e.target.value })} /></Field><Field label={t('partner.ticketPrice')}><input type="number" step="5000" className={inputCls} value={calc.price} onChange={(e) => setCalc({ ...calc, price: +e.target.value })} /></Field></div>
                <div className="rounded-lg bg-ink-50 p-3 text-sm"><p className="flex justify-between"><span>{t('partner.ticketSales')}</span><b>{fmtSum(eventSplit.gross)}</b></p><p className="flex justify-between text-emerald-700"><span>{t('partner.platformFee')}</span><b>{fmtSum(eventSplit.fee)}</b></p><p className="flex justify-between"><span>{t('partner.organizerGets')}</span><b>{fmtSum(eventSplit.net)}</b></p></div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'candidates' && (
        applications.length === 0 ? <Card className="p-8 text-center text-sm text-ink-500">{t('partner.noCands')}</Card> : (
          <Card className="divide-y divide-ink-100">
            {cands.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center gap-3 p-4">
                <ScoreRing score={a.score} size="h-12 w-12 text-xs" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-ink-900">{a.applicantName} {a.pro && <Badge color="gold" className="ml-1"><Crown className="h-3 w-3" />Pro</Badge>}</p>
                  <p className="text-sm text-ink-500">{a.headline || '—'} → {tr(a.title)} · {a.orgName}</p>
                  {a.summaryForHR && <p className="mt-1 text-xs text-ink-600">{a.summaryForHR}</p>}
                  <div className="mt-1 flex flex-wrap gap-1">{(a.strengths || []).slice(0, 4).map((s) => <Badge key={s} color="green">{s}</Badge>)}</div>
                </div>
                <div className="text-right"><select className="rounded-lg border border-ink-200 px-2 py-1.5 text-sm" value={a.status} onChange={(e) => setApplicationStatus(a, e.target.value)}>{STATUSES.map((s) => <option key={s} value={s}>{t(`apps.st.${s}`)}</option>)}</select><p className="mt-1 text-xs text-ink-400">{fmtDate(a.ts, { day: 'numeric', month: 'short' })}</p></div>
              </div>
            ))}
          </Card>
        )
      )}

      {tab === 'post' && (
        <Card className="max-w-2xl p-5">
          <form onSubmit={post} className="space-y-4">
            <Segmented value={form.kind} onChange={(v) => setForm({ ...form, kind: v })} options={[{ value: 'internships', label: t('nav.internships') }, { value: 'events', label: t('nav.events') }]} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t('partner.fTitle')}><input required className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
              <Field label={t('partner.fOrg')}><input className={inputCls} value={form.orgName} onChange={(e) => setForm({ ...form, orgName: e.target.value })} placeholder="My Company" /></Field>
            </div>
            {form.kind === 'internships' ? (
              <div className="grid gap-3 sm:grid-cols-4">
                <Field label={t('partner.fPaid')}><select className={inputCls} value={form.paid ? '1' : '0'} onChange={(e) => setForm({ ...form, paid: e.target.value === '1' })}><option value="1">{t('intern.paid')}</option><option value="0">{t('intern.free')}</option></select></Field>
                <Field label={t('intern.stipend')}><input type="number" disabled={!form.paid} className={inputCls} value={form.stipend} onChange={(e) => setForm({ ...form, stipend: e.target.value })} /></Field>
                <Field label={t('intern.months')}><input type="number" className={inputCls} value={form.months} onChange={(e) => setForm({ ...form, months: e.target.value })} /></Field>
                <Field label={t('partner.fSeats')}><input type="number" className={inputCls} value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} /></Field>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-4">
                <Field label={t('partner.fType')}><select className={inputCls} value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>{['hiring', 'hackathon', 'bootcamp', 'career'].map((x) => <option key={x} value={x}>{t(`events.type.${x}`)}</option>)}</select></Field>
                <Field label={t('partner.ticketPrice')}><input type="number" className={inputCls} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></Field>
                <Field label={t('partner.fCapacity')}><input type="number" className={inputCls} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} /></Field>
                <Field label={t('profile.city')}><input className={inputCls} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></Field>
              </div>
            )}
            <Field label={t('teams.skills')}><div className="flex flex-wrap gap-1.5">{Object.keys(SKILLS).map((s) => <button type="button" key={s} onClick={() => setForm({ ...form, skills: form.skills.includes(s) ? form.skills.filter((x) => x !== s) : [...form.skills, s] })} className={`rounded-full border px-2.5 py-1 text-xs ${form.skills.includes(s) ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 text-ink-600'}`}>{s}</button>)}</div></Field>
            {form.kind === 'events' && Number(form.price) > 0 && <p className="text-xs text-ink-500">{t('events.feeNote', { pct: EVENT_COMMISSION * 100 })}</p>}
            <Button type="submit"><PlusCircle className="h-4 w-4" />{t('partner.publish')}</Button>
            {posted && <p className="flex items-center gap-1.5 text-sm text-emerald-700"><Building2 className="h-4 w-4" />{t('partner.published')}</p>}
          </form>
        </Card>
      )}
    </div>
  );
}
