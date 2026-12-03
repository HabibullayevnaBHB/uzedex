import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Receipt, AlertTriangle, FileSignature, Wallet, Percent, Clock } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { CONTRACT_TIERS, fmtSum } from '../../lib/commerce';
import { Button, Badge } from '../../components/ui';
import DataTable, { Select } from '../../components/admin/DataTable';
import EntityForm from '../../components/admin/EntityForm';
import { Donut } from '../../components/admin/Charts';
import { AdminTitle, Kpi, StatusBadge, IconBtn, ChartCard } from './parts';
import { DAY, pct } from './util';

const MAX_RATE = 0.2; // contract commission is capped at 20%
const STATUSES = ['draft', 'pending', 'active', 'completed', 'terminated'];

export default function Contracts() {
  const { data, saveRow, removeRow } = useAdmin();
  const { t, fmtDate } = useI18n();
  const [form, setForm] = useState(null);
  const [fStatus, setFStatus] = useState('');
  const [fOrg, setFOrg] = useState('');
  const now = Date.now();
  const orgName = (id) => data.orgs.find((o) => o.id === id)?.name || id;

  const rows = useMemo(() => data.contracts
    .filter((c) => (!fStatus || c.status === fStatus) && (!fOrg || c.orgId === fOrg))
    .map((c) => ({ ...c, orgName: orgName(c.orgId), expiring: c.status === 'active' && c.end && c.end - now < 30 * DAY, collected: data.transactions.filter((x) => x.contractId === c.id && x.status === 'paid').reduce((a, b) => a + b.fee, 0) }))
    .sort((a, b) => (b.start || 0) - (a.start || 0)), [data, fStatus, fOrg]); // eslint-disable-line react-hooks/exhaustive-deps

  const active = data.contracts.filter((c) => c.status === 'active');
  const byTier = CONTRACT_TIERS.map((x) => ({ label: `${t(`partner.tier.${x.id}`)} · ${pct(x.rate)}`, value: active.filter((c) => c.tier === x.id).reduce((a, b) => a + (b.commission || 0), 0) }));

  const nextNumber = () => `UZX-${new Date().getFullYear()}-${String(data.contracts.length + 1).padStart(3, '0')}`;
  const fields = [
    { key: 'orgId', label: t('adm.org'), type: 'select', required: true, options: data.orgs.map((o) => ({ value: o.id, label: o.name })) },
    { key: 'number', label: t('adm.c.number'), required: true },
    { key: 'tier', label: t('adm.o.tier'), type: 'select', required: true, options: CONTRACT_TIERS.map((x) => ({ value: x.id, label: `${t(`partner.tier.${x.id}`)} · ${pct(x.rate)}` })) },
    { key: 'ratePct', label: t('adm.c.rate'), type: 'number', step: 0.5, min: 0, hint: t('adm.c.rateHint') },
    { key: 'hires', label: t('adm.c.hires'), type: 'number', required: true, min: 1 },
    { key: 'salary', label: t('adm.c.salary'), type: 'number', required: true, min: 0, step: 100000 },
    { key: 'start', label: t('adm.c.start'), type: 'date', required: true },
    { key: 'end', label: t('adm.c.end'), type: 'date', required: true },
    { key: 'status', label: t('adm.status'), type: 'select', required: true, options: STATUSES.map((s) => ({ value: s, label: t(`adm.st.${s}`) })) },
    { key: 'note', label: t('adm.note'), type: 'textarea' }
  ];

  const submit = async (v) => {
    const tierRate = CONTRACT_TIERS.find((x) => x.id === v.tier)?.rate || 0.1;
    const rate = v.ratePct === '' || v.ratePct == null ? tierRate : Number(v.ratePct) / 100;
    if (rate < 0 || rate > MAX_RATE) throw new Error(t('adm.c.rateMax'));
    if (v.end <= v.start) throw new Error(t('adm.c.dates'));
    const value = Number(v.hires) * Number(v.salary);
    const { ratePct, orgName: _o, expiring, collected, ...rest } = v;
    await saveRow('contracts', { ...rest, rate, value, commission: Math.round(value * rate), createdAt: v.createdAt || Date.now() }, v.id ? 'contract.update' : 'contract.create', `${v.number} · ${orgName(v.orgId)} · ${pct(rate)}`);
  };
  const strip = ({ orgName: _o, expiring, collected, ...c }) => c;
  const invoice = async (c) => {
    if (!window.confirm(t('adm.c.invoiceConfirm', { sum: fmtSum(c.commission) }))) return;
    await saveRow('transactions', { kind: 'contract', orgId: c.orgId, contractId: c.id, title: `Hiring commission ${c.number}`, gross: c.value, fee: c.commission, net: 0, ts: Date.now(), status: 'paid', method: t('adm.c.bank') }, 'contract.invoice', c.number, fmtSum(c.commission));
  };

  const cols = [
    { key: 'number', label: t('adm.c.number'), render: (c) => <div><p className="font-mono text-xs font-semibold text-ink-900">{c.number}</p><p className="text-xs text-ink-500">{c.orgName}</p></div>, csv: (c) => c.number },
    { key: 'orgName', label: t('adm.org'), render: (c) => c.orgName },
    { key: 'rate', label: t('adm.c.rate'), render: (c) => <Badge color={c.rate >= 0.2 ? 'gold' : c.rate >= 0.15 ? 'brand' : 'ink'}>{pct(c.rate)}</Badge>, csv: (c) => pct(c.rate) },
    { key: 'hires', label: t('adm.c.hires'), render: (c) => c.hires },
    { key: 'value', label: t('adm.c.value'), render: (c) => fmtSum(c.value) },
    { key: 'commission', label: t('adm.commission'), render: (c) => <b>{fmtSum(c.commission)}</b> },
    { key: 'collected', label: t('adm.c.collected'), render: (c) => fmtSum(c.collected) },
    { key: 'end', label: t('adm.c.period'), render: (c) => <span className={c.expiring ? 'flex items-center gap-1 font-medium text-amber-700' : ''}>{c.expiring && <AlertTriangle className="h-3.5 w-3.5" />}{fmtDate(c.start)} – {fmtDate(c.end)}</span>, csv: (c) => `${new Date(c.start).toISOString().slice(0, 10)} – ${new Date(c.end).toISOString().slice(0, 10)}` },
    { key: 'status', label: t('adm.status'), render: (c) => <StatusBadge s={c.status} /> }
  ];

  return (
    <div>
      <AdminTitle title={t('adm.nav.contracts')} sub={t('adm.c.sub')} action={<Button onClick={() => setForm({ number: nextNumber(), tier: 'standard', status: 'draft', hires: 1, salary: 6000000, start: now, end: now + 365 * DAY })}><Plus className="h-4 w-4" />{t('adm.c.add')}</Button>} />
      <div className="mb-4 grid gap-4 xl:grid-cols-3">
        <div className="grid grid-cols-2 gap-3 xl:col-span-2">
          <Kpi icon={FileSignature} label={t('adm.c.active')} value={active.length} tone="brand" />
          <Kpi icon={Wallet} label={t('adm.c.valueActive')} value={fmtSum(active.reduce((a, b) => a + b.value, 0))} />
          <Kpi icon={Percent} label={t('adm.c.expected')} value={fmtSum(active.reduce((a, b) => a + b.commission, 0))} tone="green" />
          <Kpi icon={Clock} label={t('adm.ov.expiring')} value={rows.filter((c) => c.expiring).length} tone="gold" />
        </div>
        <ChartCard title={t('adm.c.byTier')} table={{ head: [t('adm.o.tier'), t('adm.commission')], rows: byTier.map((b) => [b.label, fmtSum(b.value)]) }}>
          <Donut items={byTier} center={String(active.length)} sub={t('adm.c.active')} />
        </ChartCard>
      </div>
      <DataTable rows={rows} columns={cols} searchKeys={['number', 'orgName']} exportName="contracts"
        filters={<>
          <Select value={fOrg} onChange={setFOrg} options={[{ value: '', label: `${t('adm.org')}: ${t('common.all')}` }, ...data.orgs.map((o) => ({ value: o.id, label: o.name }))]} />
          <Select value={fStatus} onChange={setFStatus} options={[{ value: '', label: `${t('adm.status')}: ${t('common.all')}` }, ...STATUSES.map((s) => ({ value: s, label: t(`adm.st.${s}`) }))]} />
        </>}
        actions={(c) => (
          <div className="flex justify-end gap-0.5">
            {c.status === 'active' && <IconBtn icon={Receipt} tone="green" title={t('adm.c.invoice')} onClick={() => invoice(strip(c))} />}
            <IconBtn icon={Pencil} title={t('adm.edit')} onClick={() => setForm({ ...strip(c), ratePct: Math.round(c.rate * 1000) / 10 })} />
            <IconBtn icon={Trash2} tone="red" title={t('common.delete')} onClick={() => window.confirm(t('adm.confirm')) && removeRow('contracts', c, c.number)} />
          </div>
        )} />
      <EntityForm open={!!form} onClose={() => setForm(null)} title={form?.id ? t('adm.c.edit') : t('adm.c.add')} fields={fields} initial={form} onSubmit={submit} />
    </div>
  );
}
