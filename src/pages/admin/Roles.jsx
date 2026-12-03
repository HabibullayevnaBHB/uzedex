import { Fragment, useState } from 'react';
import { Plus, Lock, Trash2, Check } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { PERMISSION_GROUPS } from '../../services/permissions';
import { Button, Card, Badge } from '../../components/ui';
import EntityForm from '../../components/admin/EntityForm';
import { AdminTitle } from './parts';
import { roleLabel } from './util';

// Permission matrix: rows = permissions (grouped), columns = staff roles. Superadmin is locked.
export default function Roles() {
  const { roles, saveRole, deleteRole, data } = useAdmin();
  const { t } = useI18n();
  const [form, setForm] = useState(false);
  const [busy, setBusy] = useState('');
  const staff = roles.filter((r) => r.staff);
  const others = roles.filter((r) => !r.staff);

  const toggle = async (role, perm) => {
    if (role.id === 'superadmin') return;
    setBusy(`${role.id}:${perm}`);
    const has = role.permissions.includes(perm);
    await saveRole({ ...role, permissions: has ? role.permissions.filter((p) => p !== perm) : [...role.permissions, perm] });
    setBusy('');
  };
  const create = async (v) => {
    const id = v.id.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    if (!id || roles.some((r) => r.id === id)) throw new Error(t('adm.r.dup'));
    const base = roles.find((r) => r.id === v.copyFrom);
    await saveRole({ id, label: v.label, staff: true, system: false, permissions: base ? [...base.permissions] : ['dashboard.view'] });
  };
  const remove = async (r) => {
    const n = (data.users || []).filter((u) => u.role === r.id).length;
    if (n) return window.alert(t('adm.r.inUse', { n }));
    if (window.confirm(t('adm.confirm'))) await deleteRole(r);
  };

  return (
    <div>
      <AdminTitle title={t('adm.nav.roles')} sub={t('adm.r.sub')} action={<Button onClick={() => setForm(true)}><Plus className="h-4 w-4" />{t('adm.r.add')}</Button>} />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="border-b border-ink-100 bg-ink-50/60">
              <th className="px-3 py-3 text-left text-xs font-semibold uppercase text-ink-500">{t('adm.r.perm')}</th>
              {staff.map((r) => (
                <th key={r.id} className="px-2 py-3 text-center">
                  <div className="flex flex-col items-center gap-1">
                    <span className="font-semibold text-ink-900">{roleLabel(t, roles, r.id)}</span>
                    <span className="text-[10px] text-ink-400">{(data.users || []).filter((u) => u.role === r.id).length + (r.id === 'superadmin' ? 1 : 0)} {t('adm.r.people')}</span>
                    {r.id === 'superadmin' ? <Lock className="h-3 w-3 text-ink-400" /> : !r.system && <button onClick={() => remove(r)} className="text-red-500" title={t('common.delete')} aria-label={t('common.delete')}><Trash2 className="h-3.5 w-3.5" /></button>}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.entries(PERMISSION_GROUPS).map(([g, perms]) => (
              <Fragment key={g}>
                <tr className="bg-ink-50/40"><td colSpan={staff.length + 1} className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-ink-500">{t(`adm.pg.${g}`)}</td></tr>
                {perms.map((p) => (
                  <tr key={p} className="border-b border-ink-50">
                    <td className="px-3 py-2"><p className="font-medium text-ink-800">{t(`adm.p.${p}`)}</p><p className="text-[11px] text-ink-400">{p}</p></td>
                    {staff.map((r) => {
                      const on = r.id === 'superadmin' || r.permissions.includes(p);
                      return (
                        <td key={r.id} className="px-2 py-2 text-center">
                          <button disabled={r.id === 'superadmin' || busy} onClick={() => toggle(r, p)} aria-pressed={on} aria-label={`${r.id} ${p}`}
                            className={`inline-flex h-6 w-6 items-center justify-center rounded-md border transition ${on ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 bg-white hover:border-ink-400'} ${r.id === 'superadmin' ? 'opacity-60' : ''}`}>
                            {on && <Check className="h-3.5 w-3.5" />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </Card>
      <Card className="mt-4 p-4">
        <p className="mb-2 text-sm font-semibold text-ink-900">{t('adm.r.nonStaff')}</p>
        <div className="flex flex-wrap gap-2">{others.map((r) => <Badge key={r.id} color="brand">{roleLabel(t, roles, r.id)} · {(data.users || []).filter((u) => u.role === r.id).length}</Badge>)}</div>
        <p className="mt-2 text-xs text-ink-500">{t('adm.r.nonStaffHint')}</p>
      </Card>
      <EntityForm open={form} onClose={() => setForm(false)} title={t('adm.r.add')} initial={{ copyFrom: 'support' }} onSubmit={create}
        fields={[
          { key: 'id', label: t('adm.r.id'), required: true, hint: 'content_editor' },
          { key: 'label', label: t('adm.r.label'), required: true },
          { key: 'copyFrom', label: t('adm.r.copyFrom'), type: 'select', options: staff.filter((r) => r.id !== 'superadmin').map((r) => ({ value: r.id, label: roleLabel(t, roles, r.id) })) }
        ]} />
    </div>
  );
}
