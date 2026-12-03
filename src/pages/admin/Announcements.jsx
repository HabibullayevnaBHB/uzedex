import { useState } from 'react';
import { Plus, Pencil, Trash2, Power } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { Button, Badge } from '../../components/ui';
import DataTable from '../../components/admin/DataTable';
import EntityForm from '../../components/admin/EntityForm';
import { AdminTitle, IconBtn } from './parts';

// Site-wide banner shown at the top of the app (Layout.jsx) while active and not expired.
export default function Announcements() {
  const { data, saveRow, removeRow } = useAdmin();
  const { t, tr, fmtDate } = useI18n();
  const [form, setForm] = useState(null);
  const now = Date.now();
  const live = (a) => a.active && (!a.until || a.until > now);

  const fields = [
    { key: 'title', label: t('adm.n.title'), type: 'multilang', required: true },
    { key: 'body', label: t('adm.n.body'), type: 'multilang' },
    { key: 'level', label: t('adm.n.level'), type: 'select', required: true, options: ['info', 'warning'].map((l) => ({ value: l, label: t(`adm.n.level.${l}`) })) },
    { key: 'until', label: t('adm.n.until'), type: 'date' },
    { key: 'active', label: t('adm.n.active'), type: 'checkbox', checkLabel: t('adm.n.activeHint') }
  ];
  const submit = (v) => saveRow('announcements', { ...v, ts: v.ts || Date.now() }, v.id ? 'announcement.update' : 'announcement.create', tr(v.title));
  const cols = [
    { key: 'title', label: t('adm.n.title'), render: (a) => <div className="max-w-md"><p className="font-medium text-ink-900">{tr(a.title)}</p>{a.body && <p className="truncate text-xs text-ink-500">{tr(a.body)}</p>}</div>, csv: (a) => tr(a.title) },
    { key: 'level', label: t('adm.n.level'), render: (a) => <Badge color={a.level === 'warning' ? 'gold' : 'brand'}>{t(`adm.n.level.${a.level || 'info'}`)}</Badge> },
    { key: 'active', label: t('adm.status'), render: (a) => (live(a) ? <Badge color="green">{t('adm.n.live')}</Badge> : <Badge>{t('adm.n.off')}</Badge>), sort: (a) => (live(a) ? 1 : 0) },
    { key: 'until', label: t('adm.n.until'), render: (a) => (a.until ? fmtDate(a.until) : '∞') },
    { key: 'ts', label: t('adm.date'), render: (a) => fmtDate(a.ts) }
  ];

  return (
    <div>
      <AdminTitle title={t('adm.nav.announcements')} sub={t('adm.n.sub')} action={<Button onClick={() => setForm({ level: 'info', active: true })}><Plus className="h-4 w-4" />{t('adm.n.add')}</Button>} />
      <DataTable rows={[...data.announcements].sort((a, b) => b.ts - a.ts)} columns={cols} searchKeys={['title', 'body']} exportName="announcements"
        actions={(a) => (
          <div className="flex justify-end gap-0.5">
            <IconBtn icon={Power} tone={a.active ? 'red' : 'green'} title={t(a.active ? 'adm.n.disable' : 'adm.n.enable')} onClick={() => saveRow('announcements', { ...a, active: !a.active }, a.active ? 'announcement.disable' : 'announcement.enable', tr(a.title))} />
            <IconBtn icon={Pencil} title={t('adm.edit')} onClick={() => setForm(a)} />
            <IconBtn icon={Trash2} tone="red" title={t('common.delete')} onClick={() => window.confirm(t('adm.confirm')) && removeRow('announcements', a, tr(a.title))} />
          </div>
        )} />
      <EntityForm open={!!form} onClose={() => setForm(null)} title={form?.id ? t('adm.edit') : t('adm.n.add')} fields={fields} initial={form} onSubmit={submit} />
    </div>
  );
}
