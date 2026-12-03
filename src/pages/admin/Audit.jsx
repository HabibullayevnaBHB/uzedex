import { useMemo, useState } from 'react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { Badge } from '../../components/ui';
import DataTable, { Select } from '../../components/admin/DataTable';
import { AdminTitle } from './parts';
import { roleLabel } from './util';

// Append-only log of every admin action (who, what, when). Firestore rules forbid edits/deletes.
export default function Audit() {
  const { data, roles } = useAdmin();
  const { t, fmtDate } = useI18n();
  const [area, setArea] = useState('');
  const [actor, setActor] = useState('');
  const areas = [...new Set(data.audit.map((a) => a.action.split('.')[0]))].sort();
  const actors = [...new Set(data.audit.map((a) => a.actor))].sort();
  const rows = useMemo(() => data.audit.filter((a) => (!area || a.action.startsWith(`${area}.`)) && (!actor || a.actor === actor)).sort((a, b) => b.ts - a.ts), [data.audit, area, actor]);
  const tone = (a) => (/delete|block|refund|reject|terminate/.test(a) ? 'red' : /create|approve|paid|verify|unblock/.test(a) ? 'green' : /login|logout/.test(a) ? 'ink' : 'brand');
  const cols = [
    { key: 'ts', label: t('adm.date'), render: (a) => <span className="whitespace-nowrap">{fmtDate(a.ts, { dateStyle: 'medium', timeStyle: 'short' })}</span>, csv: (a) => new Date(a.ts).toISOString() },
    { key: 'actor', label: t('adm.a.actor'), render: (a) => <div><p className="text-ink-900">{a.actor}</p><p className="text-xs text-ink-500">{roleLabel(t, roles, a.actorRole)}</p></div> },
    { key: 'action', label: t('adm.a.action'), render: (a) => <Badge color={tone(a.action)}><code>{a.action}</code></Badge> },
    { key: 'target', label: t('adm.a.target'), render: (a) => <span className="block max-w-[320px] truncate">{a.target}</span> },
    { key: 'details', label: t('adm.a.details'), render: (a) => <span className="block max-w-[220px] truncate text-xs text-ink-500">{a.details || '—'}</span> }
  ];
  return (
    <div>
      <AdminTitle title={t('adm.nav.audit')} sub={t('adm.a.sub')} />
      <DataTable rows={rows} columns={cols} searchKeys={['actor', 'action', 'target', 'details']} pageSize={20} exportName="audit-log"
        filters={<>
          <Select value={area} onChange={setArea} options={[{ value: '', label: `${t('adm.a.area')}: ${t('common.all')}` }, ...areas.map((a) => ({ value: a, label: a }))]} />
          <Select value={actor} onChange={setActor} options={[{ value: '', label: `${t('adm.a.actor')}: ${t('common.all')}` }, ...actors.map((a) => ({ value: a, label: a }))]} />
        </>} />
    </div>
  );
}
