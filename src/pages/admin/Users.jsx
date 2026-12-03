import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Ban, CheckCircle2, Eye, KeyRound, Users as UsersIcon, UserCheck, UserX, Crown } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { isFirebaseConfigured } from '../../lib/firebase';
import { hashPassword, callAdmin, newId } from '../../services/platform';
import { fmtSum } from '../../lib/commerce';
import { Button, Badge, Modal } from '../../components/ui';
import DataTable, { Select } from '../../components/admin/DataTable';
import EntityForm from '../../components/admin/EntityForm';
import { AdminTitle, Kpi, StatusBadge, IconBtn, MiniTable } from './parts';
import { roleLabel, isStaff, DAY } from './util';

// scope: 'all' (every account) | 'staff' (admins, moderators, finance, HR, mentors)
export default function UsersPage({ scope = 'all' }) {
  const { data, roles, can, session, saveRow, removeRow, load } = useAdmin();
  const { t, fmtDate } = useI18n();
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [fRole, setFRole] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fPlan, setFPlan] = useState('');
  const staffPage = scope === 'staff';
  const canStaff = can('staff.manage');

  const rows = useMemo(() => (data.users || [])
    .filter((u) => !staffPage || u.role !== 'student')
    .filter((u) => (!fRole || u.role === fRole) && (!fStatus || u.status === fStatus) && (!fPlan || u.plan === fPlan))
    .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)), [data.users, staffPage, fRole, fStatus, fPlan]);

  const all = data.users || [];
  const orgName = (id) => data.orgs.find((o) => o.id === id)?.name || '';
  // who may be assigned which role: staff roles only with staff.manage; superadmin only by a superadmin
  const roleOptions = roles.filter((r) => (canStaff || !r.staff) && (r.id !== 'superadmin' || session.role === 'superadmin')).map((r) => ({ value: r.id, label: roleLabel(t, roles, r.id) }));
  const editable = (u) => u.id !== session.uid && (u.role !== 'superadmin' || session.role === 'superadmin') && (!isStaff(roles, u.role) || canStaff);

  const fields = (isNew) => [
    { key: 'name', label: t('auth.name'), required: true },
    { key: 'email', label: t('auth.email'), type: 'email', required: true },
    { key: 'password', label: isNew ? t('auth.password') : t('adm.u.newPassword'), type: 'password', required: isNew, minLength: 6, hint: isNew ? '' : t('adm.u.pwHint') },
    { key: 'role', label: t('adm.role'), type: 'select', required: true, options: roleOptions },
    { key: 'plan', label: t('adm.plan'), type: 'select', required: true, options: [{ value: 'free', label: 'Free' }, { value: 'pro_month', label: `Pro · ${t('adm.monthly')}` }, { value: 'pro_year', label: `Pro · ${t('adm.yearly')}` }] },
    { key: 'status', label: t('adm.status'), type: 'select', required: true, options: ['active', 'blocked'].map((s) => ({ value: s, label: t(`adm.st.${s}`) })) },
    { key: 'orgId', label: t('adm.u.org'), type: 'select', options: data.orgs.map((o) => ({ value: o.id, label: o.name })), hint: t('adm.u.orgHint') },
    { key: 'note', label: t('adm.note'), type: 'textarea' }
  ];

  const submit = async (v) => {
    const isNew = !v.id;
    const email = v.email.trim().toLowerCase();
    if (all.some((u) => u.email?.toLowerCase() === email && u.id !== v.id)) throw new Error(t('adm.u.dup'));
    const { password, ...rest } = v;
    let row = { ...rest, email, orgId: v.orgId || null };
    // a Pro plan set by an admin is a grant (complimentary access), visible to the user on next sign-in
    const prevPlan = all.find((u) => u.id === v.id)?.plan;
    row.grantedPlan = v.plan === 'free' ? null : prevPlan !== v.plan ? v.plan : v.grantedPlan || null;
    if (isFirebaseConfigured) {
      // Firebase Auth accounts are created/changed by Cloud Functions (functions/src/admin.js)
      if (isNew) { const r = await callAdmin('adminCreateUser', { email, password, name: v.name, role: v.role, plan: v.plan, orgId: row.orgId }); row.id = r.uid; }
      else {
        const prev = all.find((u) => u.id === v.id);
        if (prev.role !== v.role) await callAdmin('adminSetRole', { uid: v.id, role: v.role });
        if (prev.status !== v.status) await callAdmin('adminSetDisabled', { uid: v.id, disabled: v.status === 'blocked' });
        if (password) await callAdmin('adminSetPassword', { uid: v.id, password });
      }
    } else {
      if (isNew) row.id = `u-${newId().slice(0, 8)}`;
      if (password) row.passwordHash = await hashPassword(password);
    }
    if (isNew) Object.assign(row, { createdAt: Date.now(), lastActive: null, provider: 'password', createdBy: session.email });
    await saveRow('users', row, isNew ? 'user.create' : 'user.update', `${email} (${row.role})`);
  };

  const toggleBlock = async (u) => {
    const status = u.status === 'blocked' ? 'active' : 'blocked';
    if (isFirebaseConfigured) await callAdmin('adminSetDisabled', { uid: u.id, disabled: status === 'blocked' });
    await saveRow('users', { ...u, status }, status === 'blocked' ? 'user.block' : 'user.unblock', u.email);
  };
  const del = async (u) => {
    if (!window.confirm(t('adm.u.delConfirm', { email: u.email }))) return;
    if (isFirebaseConfigured) await callAdmin('adminDeleteUser', { uid: u.id });
    await removeRow('users', u, u.email);
  };

  const cols = [
    { key: 'name', label: t('auth.name'), render: (u) => <div className="min-w-0"><p className="font-medium text-ink-900">{u.name}</p><p className="text-xs text-ink-500">{u.email}</p></div> },
    { key: 'role', label: t('adm.role'), render: (u) => <Badge color={u.role === 'student' ? 'ink' : isStaff(roles, u.role) ? 'violet' : 'brand'}>{roleLabel(t, roles, u.role)}</Badge>, csv: (u) => u.role },
    ...(staffPage ? [{ key: 'orgId', label: t('adm.org'), render: (u) => orgName(u.orgId) || '—', csv: (u) => orgName(u.orgId) }] : []),
    { key: 'plan', label: t('adm.plan'), render: (u) => (u.plan && u.plan !== 'free' ? <Badge color="gold"><Crown className="h-3 w-3" />{u.plan === 'pro_year' ? t('adm.yearly') : t('adm.monthly')}</Badge> : <span className="text-ink-400">Free</span>) },
    { key: 'status', label: t('adm.status'), render: (u) => <StatusBadge s={u.status || 'active'} /> },
    { key: 'provider', label: t('adm.u.provider'), render: (u) => (u.provider === 'google.com' ? 'Google' : 'Email') },
    { key: 'createdAt', label: t('adm.u.joined'), render: (u) => (u.createdAt ? fmtDate(u.createdAt) : '—'), csv: (u) => (u.createdAt ? new Date(u.createdAt).toISOString().slice(0, 10) : '') },
    { key: 'lastActive', label: t('adm.u.lastActive'), render: (u) => (u.lastActive ? fmtDate(u.lastActive) : '—'), csv: (u) => (u.lastActive ? new Date(u.lastActive).toISOString().slice(0, 10) : '') }
  ];

  const now = Date.now();
  const roleFilterOpts = [{ value: '', label: `${t('adm.role')}: ${t('common.all')}` }, ...roles.filter((r) => !staffPage || r.id !== 'student').map((r) => ({ value: r.id, label: roleLabel(t, roles, r.id) }))];

  return (
    <div>
      <AdminTitle title={t(staffPage ? 'adm.nav.staff' : 'adm.nav.users')} sub={t(staffPage ? 'adm.staff.sub' : 'adm.u.sub')}
        action={(staffPage ? canStaff : can('users.create')) && <Button onClick={() => setForm({ role: staffPage ? 'moderator' : 'student', plan: 'free', status: 'active' })}><Plus className="h-4 w-4" />{t(staffPage ? 'adm.staff.add' : 'adm.u.add')}</Button>} />
      {!staffPage && (
        <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Kpi icon={UsersIcon} label={t('adm.ov.users')} value={all.length} tone="brand" />
          <Kpi icon={UserCheck} label={t('adm.ov.active')} value={all.filter((u) => now - (u.lastActive || 0) < 30 * DAY).length} tone="green" />
          <Kpi icon={Crown} label={t('adm.ov.pro')} value={all.filter((u) => u.plan && u.plan !== 'free').length} tone="gold" />
          <Kpi icon={UserX} label={t('adm.st.blocked')} value={all.filter((u) => u.status === 'blocked').length} tone="red" />
        </div>
      )}
      {staffPage && (
        <div className="mb-4 flex flex-wrap gap-2">
          {roles.filter((r) => r.id !== 'student').map((r) => <button key={r.id} onClick={() => setFRole(fRole === r.id ? '' : r.id)} className={`rounded-lg border px-3 py-1.5 text-sm ${fRole === r.id ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white text-ink-700'}`}>{roleLabel(t, roles, r.id)} <b>{all.filter((u) => u.role === r.id).length}</b></button>)}
        </div>
      )}
      <DataTable rows={rows} columns={cols} searchKeys={['name', 'email']} exportName={staffPage ? 'staff' : 'users'}
        filters={<>
          {!staffPage && <Select value={fRole} onChange={setFRole} options={roleFilterOpts} />}
          <Select value={fStatus} onChange={setFStatus} options={[{ value: '', label: `${t('adm.status')}: ${t('common.all')}` }, { value: 'active', label: t('adm.st.active') }, { value: 'blocked', label: t('adm.st.blocked') }]} />
          {!staffPage && <Select value={fPlan} onChange={setFPlan} options={[{ value: '', label: `${t('adm.plan')}: ${t('common.all')}` }, { value: 'free', label: 'Free' }, { value: 'pro_month', label: `Pro · ${t('adm.monthly')}` }, { value: 'pro_year', label: `Pro · ${t('adm.yearly')}` }]} />}
        </>}
        actions={(u) => (
          <div className="flex justify-end gap-0.5">
            <IconBtn icon={Eye} title={t('adm.view')} onClick={() => setView(u)} />
            {can('users.edit') && editable(u) && <IconBtn icon={Pencil} title={t('adm.edit')} onClick={() => setForm(u)} />}
            {can('users.edit') && editable(u) && <IconBtn icon={u.status === 'blocked' ? CheckCircle2 : Ban} tone={u.status === 'blocked' ? 'green' : 'red'} title={t(u.status === 'blocked' ? 'adm.u.unblock' : 'adm.u.block')} onClick={() => toggleBlock(u)} />}
            {can('users.delete') && editable(u) && <IconBtn icon={Trash2} tone="red" title={t('common.delete')} onClick={() => del(u)} />}
          </div>
        )} />
      <EntityForm open={!!form} onClose={() => setForm(null)} title={form?.id ? t('adm.u.edit') : t(staffPage ? 'adm.staff.add' : 'adm.u.add')} fields={form ? fields(!form.id) : []} initial={form} onSubmit={submit} />
      <UserView u={view} onClose={() => setView(null)} />
    </div>
  );

  function UserView({ u, onClose }) {
    if (!u) return null;
    const tx = (data.transactions || []).filter((x) => x.userId === u.id).sort((a, b) => b.ts - a.ts);
    const apps = (data.applications || []).filter((a) => a.applicantUid === u.id || a.applicantEmail === u.email);
    const acts = (data.audit || []).filter((a) => a.target?.includes(u.email)).sort((a, b) => b.ts - a.ts).slice(0, 5);
    return (
      <Modal open onClose={onClose} title={u.name} wide>
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <Info k={t('auth.email')} v={u.email} /><Info k={t('adm.role')} v={roleLabel(t, roles, u.role)} /><Info k={t('adm.plan')} v={u.plan || 'free'} />
          <Info k={t('adm.u.joined')} v={u.createdAt ? fmtDate(u.createdAt) : '—'} /><Info k={t('adm.u.lastActive')} v={u.lastActive ? fmtDate(u.lastActive) : '—'} /><Info k={t('adm.org')} v={orgName(u.orgId) || '—'} />
          <Info k={t('adm.u.spent')} v={`${fmtSum(tx.filter((x) => x.status === 'paid').reduce((a, b) => a + b.gross, 0))} so'm`} /><Info k={t('adm.u.apps')} v={apps.length} /><Info k={t('adm.status')} v={<StatusBadge s={u.status || 'active'} />} />
        </div>
        {u.note && <p className="mt-3 rounded-lg bg-ink-50 p-3 text-sm text-ink-700">{u.note}</p>}
        <h4 className="mb-2 mt-5 font-semibold text-ink-900">{t('adm.u.payments')}</h4>
        {tx.length ? <MiniTable head={[t('adm.date'), t('adm.type'), t('adm.amount'), t('adm.status')]} rows={tx.slice(0, 8).map((x) => [fmtDate(x.ts), t(`adm.kind.${x.kind}`), fmtSum(x.gross), t(`adm.st.${x.status}`)])} /> : <p className="text-sm text-ink-400">{t('adm.empty')}</p>}
        {acts.length > 0 && <><h4 className="mb-2 mt-5 font-semibold text-ink-900">{t('adm.nav.audit')}</h4><MiniTable head={[t('adm.date'), t('adm.a.action'), t('adm.a.actor')]} rows={acts.map((a) => [fmtDate(a.ts), a.action, a.actor])} /></>}
        {!isFirebaseConfigured && <p className="mt-4 flex items-center gap-1 text-xs text-ink-400"><KeyRound className="h-3 w-3" />{t('adm.u.demoPw')}</p>}
      </Modal>
    );
  }
}

const Info = ({ k, v }) => <div className="rounded-lg border border-ink-100 p-2.5"><p className="text-xs text-ink-500">{k}</p><p className="truncate font-medium text-ink-900">{v}</p></div>;
