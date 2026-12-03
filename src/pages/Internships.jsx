import { useMemo, useState } from 'react';
import { Building2, Clock, MapPin, Wallet, Users, CalendarClock, GraduationCap } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Segmented } from '../components/ui';
import ApplyModal, { useVerifiedSkills } from '../components/ApplyModal';
import { ApplicationsList } from './Profile';
import { useI18n } from '../i18n';
import { useHub } from '../context/HubContext';
import { fmtSum } from '../lib/commerce';

export default function Internships() {
  const { t, tr, fmtDate } = useI18n();
  const { catalog, orgName, myApplications } = useHub();
  const skills = useVerifiedSkills();
  const [filter, setFilter] = useState('all');
  const [target, setTarget] = useState(null);
  const applied = new Set(myApplications.map((a) => a.targetId));

  const list = useMemo(() => catalog.internships
    .filter((i) => filter === 'all' || (filter === 'paid' ? i.paid : !i.paid))
    .map((i) => ({ ...i, match: i.skills.length ? Math.round((i.skills.filter((s) => skills.includes(s)).length / i.skills.length) * 100) : 0 }))
    .sort((a, b) => b.match - a.match), [catalog.internships, filter, skills]);

  return (
    <div>
      <PageHeader title={t('intern.title')} subtitle={t('intern.subtitle')}
        action={<Segmented value={filter} onChange={setFilter} options={[{ value: 'all', label: t('common.all') }, { value: 'paid', label: t('intern.paid') }, { value: 'free', label: t('intern.free') }]} />} />
      <div className="grid gap-4 lg:grid-cols-2">
        {list.map((i) => (
          <Card key={i.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap gap-1.5">{i.paid ? <Badge color="green"><Wallet className="h-3 w-3" />{t('intern.paid')}</Badge> : <Badge color="brand"><GraduationCap className="h-3 w-3" />{t('intern.freeCert')}</Badge>}{i.hire && <Badge color="gold">{t('intern.hire')}</Badge>}</div>
                <h3 className="mt-2 font-semibold text-ink-900">{tr(i.title)}</h3>
                <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-500">
                  <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{orgName(i.orgId, i.orgName)}</span>
                  <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{i.months} {t('intern.months')}</span>
                  <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{t(`intern.fmt.${i.format}`)}</span>
                </p>
              </div>
              <div className="text-right"><p className="text-lg font-bold text-emerald-700">{i.match}%</p><p className="text-[11px] text-ink-400">{t('career.match')}</p></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{i.skills.map((s) => <Badge key={s} color={skills.includes(s) ? 'green' : 'ink'}>{s}</Badge>)}</div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-500">
              {i.paid && <span>{t('intern.stipend')}: <b className="text-ink-800">{fmtSum(i.stipend)} {t('career.sum')}/{t('intern.mo')}</b></span>}
              <span className="flex items-center gap-1"><Users className="h-3.5 w-3.5" />{t('intern.seats', { n: i.seats, a: i.applicants })}</span>
              <span className="flex items-center gap-1"><CalendarClock className="h-3.5 w-3.5" />{t('intern.deadline')}: {fmtDate(i.deadline, { day: 'numeric', month: 'short' })}</span>
            </div>
            <div className="mt-4">
              {applied.has(i.id) ? <Badge color="green">{t('cv.sent')}</Badge> : <Button size="sm" onClick={() => setTarget({ kind: 'internship', id: i.id, title: i.title, org: orgName(i.orgId, i.orgName), orgId: i.orgId, skills: i.skills })}>{t('intern.apply')}</Button>}
            </div>
          </Card>
        ))}
      </div>
      <div className="mt-8"><h2 className="mb-3 font-semibold text-ink-900">{t('apps.title')}</h2><ApplicationsList /></div>
      {target && <ApplyModal target={target} onClose={() => setTarget(null)} />}
    </div>
  );
}
