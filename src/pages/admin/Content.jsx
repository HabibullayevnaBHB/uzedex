import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, X, Pencil, Trash2, Plus, MessageSquareX, Ban, EyeOff } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { fmtSum } from '../../lib/commerce';
import { deleteMessage } from '../../lib/store';
import { adminCatalog } from '../../services/platform';
import { LESSONS, INTERNSHIPS, EVENTS, TEAMS, MENTORS } from '../../data/marketplace';
import { Button, Badge } from '../../components/ui';
import DataTable, { Select } from '../../components/admin/DataTable';
import EntityForm from '../../components/admin/EntityForm';
import { AdminTitle, StatusBadge, IconBtn, Tabs } from './parts';

const SEED = { lessons: LESSONS, internships: INTERNSHIPS, events: EVENTS, teams: TEAMS, mentors: MENTORS };
const LISTING_COLS = ['lessons', 'internships', 'events', 'teams'];

export default function Content() {
  const { data, saveRow, removeRow } = useAdmin();
  const { t, tr, fmtDate } = useI18n();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'listings';
  const [fType, setFType] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [form, setForm] = useState(null);

  const orgName = (id) => data.orgs.find((o) => o.id === id)?.name || '';
  const mentors = adminCatalog(MENTORS, data.mentors);
  const listings = useMemo(() => LISTING_COLS.flatMap((col) => adminCatalog(SEED[col], data[col]).map((x) => ({ ...x, _col: col, _title: tr(x.title || x.name), _owner: x.orgId ? orgName(x.orgId) : x.mentorId ? mentors.find((m) => m.id === x.mentorId)?.name : x.ownerUid ? t('adm.m.user') : 'Uzedex' })))
    .filter((x) => (!fType || x._col === fType) && (!fStatus || (x.status || 'approved') === fStatus))
    .sort((a, b) => (a.status === 'pending' ? -1 : 0) - (b.status === 'pending' ? -1 : 0) || (b.ts || 0) - (a.ts || 0)), [data, fType, fStatus, tr]); // eslint-disable-line react-hooks/exhaustive-deps
  const pendingN = LISTING_COLS.reduce((a, c) => a + data[c].filter((x) => x.status === 'pending' && !x.deleted).length, 0);
  const openReports = data.reports.filter((r) => r.status === 'open');

  const strip = ({ _col, _title, _owner, ...x }) => x;
  const setStatus = (x, status) => saveRow(x._col, { ...strip(x), status, moderatedAt: Date.now() }, `listing.${status === 'approved' ? 'approve' : 'reject'}`, `${x._col}: ${x._title}`);
  const del = async (x) => {
    if (!window.confirm(t('adm.confirm'))) return;
    if (x.seed) await saveRow(x._col, { id: x.id, deleted: true }, `${x._col}.delete`, x._title);   // seed items are hidden via a tombstone
    else await removeRow(x._col, strip(x), x._title);
  };

  const fieldsFor = (col) => {
    const status = { key: 'status', label: t('adm.status'), type: 'select', required: true, options: ['pending', 'approved', 'rejected'].map((s) => ({ value: s, label: t(`adm.st.${s}`) })) };
    const orgSel = { key: 'orgId', label: t('adm.org'), type: 'select', options: data.orgs.map((o) => ({ value: o.id, label: o.name })) };
    if (col === 'lessons') return [{ key: 'title', label: t('adm.m.title'), type: 'multilang', required: true }, { key: 'mentorId', label: t('adm.f.mentor'), type: 'select', required: true, options: mentors.map((m) => ({ value: m.id, label: m.name })) }, { key: 'price', label: t('adm.m.price'), type: 'number', min: 0, step: 1000 }, { key: 'seats', label: t('adm.m.seats'), type: 'number', min: 1 }, { key: 'start', label: t('adm.c.start'), type: 'date' }, { key: 'duration', label: t('adm.m.duration'), type: 'number', min: 15 }, status];
    if (col === 'internships') return [{ key: 'title', label: t('adm.m.title'), type: 'multilang', required: true }, orgSel, { key: 'paid', label: t('intern.paid'), type: 'checkbox', checkLabel: t('intern.paid') }, { key: 'stipend', label: t('intern.stipend'), type: 'number', min: 0, step: 100000 }, { key: 'months', label: t('adm.m.months'), type: 'number', min: 1 }, { key: 'seats', label: t('adm.m.seats'), type: 'number', min: 1 }, { key: 'format', label: t('adm.m.format'), type: 'select', options: ['office', 'hybrid', 'remote'].map((f) => ({ value: f, label: t(`intern.fmt.${f}`) })) }, { key: 'deadline', label: t('intern.deadline'), type: 'date' }, status];
    if (col === 'events') return [{ key: 'title', label: t('adm.m.title'), type: 'multilang', required: true }, orgSel, { key: 'type', label: t('adm.type'), type: 'select', options: ['hiring', 'hackathon', 'bootcamp', 'career'].map((f) => ({ value: f, label: t(`events.type.${f}`) })) }, { key: 'price', label: t('adm.m.price'), type: 'number', min: 0, step: 1000 }, { key: 'capacity', label: t('adm.m.capacity'), type: 'number', min: 1 }, { key: 'city', label: t('adm.o.city') }, { key: 'start', label: t('adm.c.start'), type: 'date' }, status];
    return [{ key: 'name', label: t('adm.m.title'), type: 'multilang', required: true }, { key: 'goal', label: t('adm.m.goal'), type: 'multilang' }, { key: 'max', label: t('adm.m.max'), type: 'number', min: 2 }, { key: 'emoji', label: 'Emoji' }, status];
  };
  const mentorFields = [
    { key: 'name', label: t('auth.name'), required: true }, { key: 'org', label: t('adm.org') },
    { key: 'role', label: t('adm.m.position'), type: 'multilang', required: true },
    { key: 'skillsText', label: t('adm.m.skills'), hint: 'React, SQL, Docker', full: true },
    { key: 'rating', label: t('adm.m.rating'), type: 'number', step: 0.1, min: 0 }, { key: 'color', label: t('adm.m.color'), hint: '#1d54c4' },
    { key: 'status', label: t('adm.status'), type: 'select', required: true, options: ['approved', 'pending', 'rejected'].map((s) => ({ value: s, label: t(`adm.st.${s}`) })) }
  ];
  const submit = async (v) => {
    const col = form._col;
    const { skillsText, ...rest } = strip(v);
    const row = col === 'mentors' ? { ...rest, skills: String(skillsText || '').split(',').map((s) => s.trim()).filter(Boolean), students: v.students || 0 } : { ...rest, ts: v.ts || Date.now() };
    await saveRow(col, row, v.id ? `${col}.update` : `${col}.create`, tr(row.title || row.name));
  };

  const resolveReport = async (r, removeMsg) => {
    if (removeMsg && r.teamId && r.messageId) await deleteMessage(r.teamId, r.messageId);
    await saveRow('reports', { ...r, status: removeMsg ? 'resolved' : 'dismissed', resolvedAt: Date.now() }, removeMsg ? 'report.remove' : 'report.dismiss', `${r.author}: ${String(r.text).slice(0, 60)}`);
  };
  const blockAuthor = async (r) => {
    const u = data.users.find((x) => x.id === r.authorUid);
    if (!u) return window.alert(t('adm.m.noAuthor'));
    if (!window.confirm(t('adm.m.blockConfirm', { name: u.name }))) return;
    await saveRow('users', { ...u, status: 'blocked' }, 'user.block', u.email, 'report');
    await resolveReport(r, true);
  };

  const lCols = [
    { key: '_title', label: t('adm.m.title'), render: (x) => <div className="max-w-[280px]"><p className="truncate font-medium text-ink-900">{x._title}</p><p className="text-xs text-ink-500">{x._owner}</p></div> },
    { key: '_col', label: t('adm.type'), render: (x) => <Badge color={{ lessons: 'violet', internships: 'brand', events: 'gold', teams: 'green' }[x._col]}>{t(`adm.m.type.${x._col}`)}</Badge> },
    { key: 'price', label: t('adm.m.price'), render: (x) => (x._col === 'internships' ? (x.paid ? fmtSum(x.stipend) : t('intern.free')) : x.price ? fmtSum(x.price) : x._col === 'teams' ? `${x.members || 0}/${x.max || '∞'}` : t('intern.free')), csv: (x) => x.price || x.stipend || '' },
    { key: 'source', label: t('adm.m.source'), render: (x) => (x.seed ? <span className="text-xs text-ink-400">{t('adm.m.demo')}</span> : <span className="text-xs text-brand-700">{t('adm.m.partner')}</span>), sort: (x) => (x.seed ? 1 : 0), csv: (x) => (x.seed ? 'seed' : 'partner') },
    { key: 'status', label: t('adm.status'), render: (x) => <StatusBadge s={x.status || 'approved'} /> }
  ];
  const mCols = [
    { key: 'name', label: t('auth.name'), render: (m) => <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: m.color || '#3a4a61' }}>{m.name?.[0]}</span><div><p className="font-medium text-ink-900">{m.name}</p><p className="text-xs text-ink-500">{tr(m.role)}</p></div></div> },
    { key: 'org', label: t('adm.org') },
    { key: 'skills', label: t('adm.m.skills'), render: (m) => (m.skills || []).join(', '), csv: (m) => (m.skills || []).join('; ') },
    { key: 'rating', label: t('adm.m.rating'), render: (m) => `★ ${m.rating ?? '—'}` },
    { key: 'lessons', label: t('adm.m.type.lessons'), render: (m) => adminCatalog(LESSONS, data.lessons).filter((l) => l.mentorId === m.id).length, sort: (m) => adminCatalog(LESSONS, data.lessons).filter((l) => l.mentorId === m.id).length },
    { key: 'status', label: t('adm.status'), render: (m) => <StatusBadge s={m.status || 'approved'} /> }
  ];
  const rCols = [
    { key: 'ts', label: t('adm.date'), render: (r) => fmtDate(r.ts, { dateStyle: 'medium', timeStyle: 'short' }), csv: (r) => new Date(r.ts).toISOString() },
    { key: 'text', label: t('adm.m.message'), render: (r) => <div className="max-w-[300px]"><p className="truncate text-ink-900">“{r.text}”</p><p className="text-xs text-ink-500">{r.author} · {tr(data.teams.find((x) => x.id === r.teamId)?.name || TEAMS.find((x) => x.id === r.teamId)?.name) || r.teamId}</p></div> },
    { key: 'reporter', label: t('adm.m.reporter') },
    { key: 'reason', label: t('adm.m.reason'), render: (r) => t(`adm.m.reason.${r.reason}`) },
    { key: 'status', label: t('adm.status'), render: (r) => <StatusBadge s={r.status} /> }
  ];

  return (
    <div>
      <AdminTitle title={t('adm.nav.content')} sub={t('adm.m.sub')} action={tab === 'mentors' && <Button onClick={() => setForm({ _col: 'mentors', status: 'approved', rating: 5, color: '#1d54c4' })}><Plus className="h-4 w-4" />{t('adm.m.addMentor')}</Button>} />
      <Tabs value={tab} onChange={(v) => setParams({ tab: v })} items={[
        { value: 'listings', label: t('adm.m.listings'), count: pendingN, alert: pendingN > 0 },
        { value: 'mentors', label: t('adm.m.mentors'), count: mentors.length },
        { value: 'reports', label: t('adm.m.reports'), count: openReports.length, alert: openReports.length > 0 }
      ]} />
      {tab === 'listings' && (
        <DataTable rows={listings} columns={lCols} searchKeys={['_title', '_owner']} exportName="listings"
          filters={<>
            <Select value={fType} onChange={setFType} options={[{ value: '', label: `${t('adm.type')}: ${t('common.all')}` }, ...LISTING_COLS.map((c) => ({ value: c, label: t(`adm.m.type.${c}`) }))]} />
            <Select value={fStatus} onChange={setFStatus} options={[{ value: '', label: `${t('adm.status')}: ${t('common.all')}` }, ...['pending', 'approved', 'rejected'].map((s) => ({ value: s, label: t(`adm.st.${s}`) }))]} />
          </>}
          actions={(x) => (
            <div className="flex justify-end gap-0.5">
              {x.status !== 'approved' && <IconBtn icon={Check} tone="green" title={t('adm.m.approve')} onClick={() => setStatus(x, 'approved')} />}
              {x.status !== 'rejected' && <IconBtn icon={X} tone="red" title={t('adm.m.reject')} onClick={() => setStatus(x, 'rejected')} />}
              <IconBtn icon={Pencil} title={t('adm.edit')} onClick={() => setForm(x)} />
              <IconBtn icon={Trash2} tone="red" title={t('common.delete')} onClick={() => del(x)} />
            </div>
          )} />
      )}
      {tab === 'mentors' && (
        <DataTable rows={mentors} columns={mCols} searchKeys={['name', 'org']} exportName="mentors"
          actions={(m) => (
            <div className="flex justify-end gap-0.5">
              <IconBtn icon={Pencil} title={t('adm.edit')} onClick={() => setForm({ ...m, _col: 'mentors', skillsText: (m.skills || []).join(', ') })} />
              <IconBtn icon={Trash2} tone="red" title={t('common.delete')} onClick={() => del({ ...m, _col: 'mentors', _title: m.name })} />
            </div>
          )} />
      )}
      {tab === 'reports' && (
        <DataTable rows={[...data.reports].sort((a, b) => (a.status === 'open' ? -1 : 1) - (b.status === 'open' ? -1 : 1) || b.ts - a.ts)} columns={rCols} searchKeys={['text', 'author', 'reporter']} exportName="reports"
          actions={(r) => r.status === 'open' && (
            <div className="flex justify-end gap-0.5">
              <IconBtn icon={MessageSquareX} tone="red" title={t('adm.m.removeMsg')} onClick={() => resolveReport(r, true)} />
              <IconBtn icon={Ban} tone="red" title={t('adm.m.blockAuthor')} onClick={() => blockAuthor(r)} />
              <IconBtn icon={EyeOff} title={t('adm.m.dismiss')} onClick={() => resolveReport(r, false)} />
            </div>
          )} />
      )}
      <EntityForm open={!!form} onClose={() => setForm(null)} title={form?.id ? t('adm.edit') : t('adm.m.addMentor')} fields={form ? (form._col === 'mentors' ? mentorFields : fieldsFor(form._col)) : []} initial={form} onSubmit={submit} />
    </div>
  );
}
