import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Users, Plus, ArrowLeft, Target, LogOut, Crown } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Modal, Field, inputCls, Segmented } from '../components/ui';
import ChatView from '../components/ChatView';
import { useVerifiedSkills } from '../components/ApplyModal';
import { useI18n } from '../i18n';
import { useHub } from '../context/HubContext';
import { seedMessagesIfEmpty } from '../lib/store';
import { TEAM_SEED_MESSAGES } from '../data/marketplace';
import { SKILLS } from '../data/skills';

function TeamRoom({ team }) {
  const { t, tr } = useI18n();
  const { leaveTeam } = useHub();
  const nav = useNavigate();
  useEffect(() => { seedMessagesIfEmpty(team.id, TEAM_SEED_MESSAGES[team.id] || []); }, [team.id]);
  return (
    <div className="flex h-[calc(100vh-10rem)] flex-col overflow-hidden rounded-xl border border-ink-100 bg-white lg:h-[calc(100vh-6.5rem)]">
      <div className="flex items-center gap-3 border-b border-ink-100 px-3 py-2.5">
        <Link to="/app/teams" className="rounded-lg p-1.5 text-ink-500 hover:bg-ink-100"><ArrowLeft className="h-5 w-5" /></Link>
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-100 text-xl">{team.emoji}</div>
        <div className="min-w-0 flex-1"><p className="truncate font-semibold text-ink-900">{tr(team.name)}</p><p className="truncate text-xs text-ink-500">{t('teams.members', { n: team.members })} · {tr(team.goal)}</p></div>
        <Button size="sm" variant="ghost" onClick={async () => { await leaveTeam(team.id); nav('/app/teams'); }}><LogOut className="h-4 w-4" /><span className="hidden sm:inline">{t('teams.leave')}</span></Button>
      </div>
      <div className="flex items-center gap-2 border-b border-amber-100 bg-amber-50/60 px-4 py-1.5 text-xs text-amber-900"><Target className="h-3.5 w-3.5" />{t('teams.pinned')}: {tr(team.goal)}</div>
      <ChatView roomId={team.id} className="flex-1" />
    </div>
  );
}

export default function Teams() {
  const { id } = useParams();
  const { t, tr } = useI18n();
  const { catalog, profile, joinTeam, createTeam, canCreateTeam } = useHub();
  const skills = useVerifiedSkills();
  const nav = useNavigate();
  const [tab, setTab] = useState('rec');
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', goal: '', skills: [], emoji: '🎯' });
  const joined = new Set(profile.joinedTeams || []);

  const teams = useMemo(() => catalog.teams.map((tm) => ({ ...tm, fit: (tm.skills || []).filter((s) => skills.includes(s)).length })).sort((a, b) => b.fit - a.fit || b.members - a.members), [catalog.teams, skills]);
  const team = id && catalog.teams.find((x) => x.id === id);
  if (team) return <TeamRoom team={team} />;
  const list = tab === 'mine' ? teams.filter((x) => joined.has(x.id)) : teams;

  const submit = async (e) => {
    e.preventDefault();
    const tm = await createTeam(form);
    setCreating(false); nav(`/app/teams/${tm.id}`);
  };

  return (
    <div>
      <PageHeader title={t('teams.title')} subtitle={t('teams.subtitle')}
        action={<div className="flex flex-wrap gap-2"><Segmented value={tab} onChange={setTab} options={[{ value: 'rec', label: t('teams.recommended') }, { value: 'mine', label: t('teams.mine', { n: joined.size }) }]} /><Button onClick={() => setCreating(true)}><Plus className="h-4 w-4" />{t('teams.create')}</Button></div>} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((tm) => (
          <Card key={tm.id} className="flex flex-col p-5">
            <div className="flex items-center gap-3"><div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-100 text-2xl">{tm.emoji}</div><div className="min-w-0"><p className="truncate font-semibold text-ink-900">{tr(tm.name)}</p><p className="flex items-center gap-1 text-xs text-ink-500"><Users className="h-3.5 w-3.5" />{t('teams.membersMax', { n: tm.members, max: tm.max })}</p></div></div>
            <p className="mt-3 flex gap-1.5 text-sm text-ink-700"><Target className="mt-0.5 h-4 w-4 shrink-0 text-gold-500" />{tr(tm.goal)}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">{(tm.skills || []).map((s) => <Badge key={s} color={skills.includes(s) ? 'green' : 'ink'}>{s}</Badge>)}</div>
            {tm.fit > 0 && <p className="mt-2 text-xs font-medium text-emerald-700">{t('teams.fit')}</p>}
            <div className="mt-auto pt-4">
              {joined.has(tm.id) ? <Button size="sm" variant="brand" onClick={() => nav(`/app/teams/${tm.id}`)}>{t('teams.open')}</Button>
                : <Button size="sm" onClick={async () => { await joinTeam(tm.id); nav(`/app/teams/${tm.id}`); }}>{t('teams.join')}</Button>}
            </div>
          </Card>
        ))}
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title={t('teams.create')}>
        {!canCreateTeam ? (
          <div className="py-4 text-center"><Crown className="mx-auto h-10 w-10 text-gold-500" /><p className="mt-3 text-ink-800">{t('teams.limit')}</p><Link to="/app/pro"><Button variant="gold" className="mt-4">{t('pro.upgrade')}</Button></Link></div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-[auto_1fr] gap-3">
              <Field label="🙂"><select className={inputCls} value={form.emoji} onChange={(e) => setForm({ ...form, emoji: e.target.value })}>{['🎯', '🚀', '💻', '🤖', '📊', '🎨', '🇬🇧', '📚'].map((x) => <option key={x}>{x}</option>)}</select></Field>
              <Field label={t('teams.name')}><input required className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
            </div>
            <Field label={t('teams.goal')}><input required className={inputCls} value={form.goal} onChange={(e) => setForm({ ...form, goal: e.target.value })} placeholder={t('teams.goalPh')} /></Field>
            <Field label={t('teams.skills')}>
              <div className="flex flex-wrap gap-1.5">{Object.keys(SKILLS).map((s) => <button type="button" key={s} onClick={() => setForm({ ...form, skills: form.skills.includes(s) ? form.skills.filter((x) => x !== s) : [...form.skills, s] })} className={`rounded-full border px-2.5 py-1 text-xs ${form.skills.includes(s) ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 text-ink-600'}`}>{s}</button>)}</div>
            </Field>
            <Button type="submit" className="w-full">{t('teams.create')}</Button>
          </form>
        )}
      </Modal>
    </div>
  );
}
