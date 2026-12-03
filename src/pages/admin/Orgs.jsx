import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, BadgeCheck, ShieldOff, Building2, FileSignature, Percent } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { CONTRACT_TIERS, fmtSum } from '../../lib/commerce';
import { Button, Badge } from '../../components/ui';
import DataTable, { Select } from '../../components/admin/DataTable';
import EntityForm from '../../components/admin/EntityForm';
import { AdminTitle, Kpi, StatusBadge, IconBtn } from './parts';
import { pct } from './util';

const clean = ({ fee, nContracts, hr, ...o }) => o;

export default function Orgs() {
  const { data, saveRow, removeRow } = useAdmin();
  const { t, fmtDate } = useI18n();
  const [form, setForm] = useState(null);
  const [fTier, setFTier] = useState('');

  const rows = useMemo(() => data.orgs.map((o) => {
    const contracts = data.contracts.filter((c) => c.orgId === o.id);
    const fee = data.transactions.filter((x) => x.orgId === o.id && x.status === 'paid').reduce((a, b) => a + (b.fee || 0), 0);
    const hr = data.users.filter((u) => u.role === 'hr' && u.orgId === o.id).length;
    return { ...o, nContracts: contracts.filter((c) => c.status === 'active').length, fee, hr };
  }).filter((o) => !fTier || o.tier === fTier), [data, fTier]);

  const tierLabel = (id) => `${t(`partner.tier.${id}`)} · ${pct(CONTRACT_TIERS.find((x) => x.id === id)?.rate)}`;
  const fields = [
    { key: 'name', label: t('adm.o.name'), required: true },
    { key: 'city', label: t('adm.o.city'), required: true },
    { key: 'inn', label: t('adm.o.inn'), hint: t('adm.o.innHint') },
    { key: 'tier', label: t('adm.o.tier'), type: 'select', required: true, options: CONTRACT_TIERS.map((x) => ({ value: x.id, label: tierLabel(x.id) })) },
    { key: 'contact', label: t('adm.o.contact') },
    { key: 'email', label: t('auth.email'), type: 'email' },
    { key: 'phone', label: t('adm.o.phone') },
    { key: 'status', label: t('adm.status'), type: 'select', required: true, options: ['active', 'blocked'].map((s) => ({ value: s, label: t(`adm.st.${s}`) })) },
    { key: 'verified', label: t('adm.o.verified'), type: 'checkbox', checkLabel: t('adm.o.verifiedHint') },
    { key: 'note', label: t('adm.note'), type: 'textarea' }
  ];
  const submit = async (v) => { const isNew = !v.id; await saveRow('orgs', { ...clean(v), createdAt: v.createdAt || Date.now() }, isNew ? 'org.create' : 'org.update', v.name); };
  const del = async (o) => {
    if (data.contracts.some((c) => c.orgId === o.id && c.status === 'active')) return window.alert(t('adm.o.hasContracts'));
    if (window.confirm(t('adm.confirm'))) await removeRow('orgs', o, o.name);
  };

  const cols = [
    { key: 'name', label: t('adm.o.name'), render: (o) => <div><p className="flex items-center gap-1 font-medium text-ink-900">{o.name}{o.verified && <BadgeCheck className="h-4 w-4 text-brand-600" />}</p><p className="text-xs text-ink-500">{o.city}{o.inn ? ` · INN ${o.inn}` : ''}</p></div> },
    { key: 'tier', label: t('adm.o.tier'), render: (o) => <Badge color={o.tier === 'premium' ? 'gold' : o.tier === 'standard' ? 'brand' : 'ink'}>{tierLabel(o.tier)}</Badge>, csv: (o) => o.tier },
    { key: 'contact', label: t('adm.o.contact'), render: (o) => <div className="text-xs"><p className="text-ink-800">{o.contact || '—'}</p><p className="text-ink-500">{o.phone}</p></div> },
    { key: 'hr', label: 'HR', render: (o) => o.hr },
    { key: 'nContracts', label: t('adm.o.contracts'), render: (o) => o.nContracts },
    { key: 'fee', label: t('adm.commission'), render: (o) => <b>{fmtSum(o.fee)}</b> },
    { key: 'status', label: t('adm.status'), render: (o) => <StatusBadge s={o.status || 'active'} /> },
    { key: 'createdAt', label: t('adm.o.since'), render: (o) => (o.createdAt ? fmtDate(o.createdAt) : '—'), csv: (o) => (o.createdAt ? new Date(o.createdAt).toISOString().slice(0, 10) : '') }
  ];

  return (
    <div>
      <AdminTitle title={t('adm.nav.orgs')} sub={t('adm.o.sub')} action={<Button onClick={() => setForm({ tier: 'standard', status: 'active', verified: false })}><Plus className="h-4 w-4" />{t('adm.o.add')}</Button>} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Building2} label={t('adm.nav.orgs')} value={data.orgs.length} tone="brand" />
        <Kpi icon={BadgeCheck} label={t('adm.o.verifiedN')} value={data.orgs.filter((o) => o.verified).length} tone="green" />
        <Kpi icon={FileSignature} label={t('adm.c.active')} value={data.contracts.filter((c) => c.status === 'active').length} tone="violet" />
        <Kpi icon={Percent} label={t('adm.o.feeTotal')} value={fmtSum(rows.reduce((a, b) => a + b.fee, 0))} tone="gold" />
      </div>
      <DataTable rows={rows} columns={cols} searchKeys={['name', 'city', 'inn', 'contact', 'email']} exportName="organizations"
        filters={<Select value={fTier} onChange={setFTier} options={[{ value: '', label: `${t('adm.o.tier')}: ${t('common.all')}` }, ...CONTRACT_TIERS.map((x) => ({ value: x.id, label: tierLabel(x.id) }))]} />}
        actions={(o) => (
          <div className="flex justify-end gap-0.5">
            <IconBtn icon={o.verified ? ShieldOff : BadgeCheck} tone={o.verified ? 'ink' : 'green'} title={t(o.verified ? 'adm.o.unverify' : 'adm.o.verify')} onClick={() => saveRow('orgs', { ...clean(o), verified: !o.verified }, o.verified ? 'org.unverify' : 'org.verify', o.name)} />
            <IconBtn icon={Pencil} title={t('adm.edit')} onClick={() => setForm(o)} />
            <IconBtn icon={Trash2} tone="red" title={t('common.delete')} onClick={() => del(o)} />
          </div>
        )} />
      <EntityForm open={!!form} onClose={() => setForm(null)} title={form?.id ? t('adm.o.edit') : t('adm.o.add')} fields={fields} initial={form} onSubmit={submit} />
    </div>
  );
}
