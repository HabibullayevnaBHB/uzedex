import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Undo2, CheckCircle2, Wallet, Percent, HandCoins, RotateCcw, Calculator } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { fmtSum } from '../../lib/commerce';
import { MENTORS } from '../../data/marketplace';
import { Button, Badge } from '../../components/ui';
import DataTable, { Select } from '../../components/admin/DataTable';
import { StackedBars, LineChart, HBars, Legend, SERIES_COLORS } from '../../components/admin/Charts';
import { AdminTitle, Kpi, StatusBadge, IconBtn, ChartCard, Tabs } from './parts';
import { lastMonths, monthKey, DAY, pct } from './util';
import { KINDS } from './Overview';

const PERIODS = { d30: 30, d90: 90, m12: 365, all: 99999 };

export default function Finance() {
  const { data, can, saveRow } = useAdmin();
  const { t, tr, lang, fmtDate } = useI18n();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') || 'summary';
  const [period, setPeriod] = useState('m12');
  const [fKind, setFKind] = useState('');
  const [fStatus, setFStatus] = useState('');
  const [fPayout, setFPayout] = useState('');
  const now = Date.now();

  const users = useMemo(() => Object.fromEntries(data.users.map((u) => [u.id, u])), [data.users]);
  const payeeName = (p) => { const [k, id] = String(p).split(':'); return k === 'org' ? data.orgs.find((o) => o.id === id)?.name || id : (data.mentors.find((m) => m.id === id) || MENTORS.find((m) => m.id === id))?.name || id; };

  const inPeriod = data.transactions.filter((x) => now - x.ts < PERIODS[period] * DAY);
  const paid = inPeriod.filter((x) => x.status === 'paid');
  const k = {
    gross: paid.reduce((a, b) => a + b.gross, 0), fee: paid.reduce((a, b) => a + b.fee, 0), net: paid.reduce((a, b) => a + (b.net || 0), 0),
    refunds: inPeriod.filter((x) => x.status === 'refunded').reduce((a, b) => a + b.gross, 0), n: paid.length
  };

  const months = lastMonths(12, lang);
  const monthly = months.map((mo) => {
    const xs = data.transactions.filter((x) => x.status === 'paid' && monthKey(x.ts) === mo.key);
    return { label: mo.label, values: Object.fromEntries(KINDS.map((kk) => [kk, xs.filter((x) => x.kind === kk).reduce((a, b) => a + b.fee, 0)])), gross: xs.reduce((a, b) => a + b.gross, 0) };
  });
  const series = KINDS.map((kk) => ({ key: kk, label: t(`adm.kind.${kk}`) }));
  const methods = Object.entries(paid.reduce((m, x) => ({ ...m, [x.method || '—']: (m[x.method || '—'] || 0) + x.gross }), {})).map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);

  const txRows = useMemo(() => data.transactions.filter((x) => (!fKind || x.kind === fKind) && (!fStatus || x.status === fStatus)).map((x) => ({ ...x, userName: users[x.userId]?.name || '—', titleS: tr(x.title) })).sort((a, b) => b.ts - a.ts), [data.transactions, fKind, fStatus, users, tr]);
  const payoutRows = useMemo(() => data.payouts.filter((p) => !fPayout || p.status === fPayout).map((p) => ({ ...p, payeeName: payeeName(p.payee) })).sort((a, b) => (b.month > a.month ? 1 : b.month < a.month ? -1 : 0)), [data.payouts, fPayout]); // eslint-disable-line react-hooks/exhaustive-deps

  const refund = async (x) => {
    if (!window.confirm(t('adm.f.refundConfirm', { sum: fmtSum(x.gross) }))) return;
    const { userName, titleS, ...row } = x;
    await saveRow('transactions', { ...row, status: 'refunded', refundedAt: Date.now() }, 'tx.refund', `${tr(x.title)} · ${fmtSum(x.gross)}`);
  };
  const markPaid = async (p) => { const { payeeName: _n, ...row } = p; await saveRow('payouts', { ...row, status: 'paid', paidAt: Date.now() }, 'payout.paid', `${p.payee} · ${p.month} · ${fmtSum(p.amount)}`); };
  // Recalculate this month's partner payouts from paid transactions (net = gross − platform fee)
  const generate = async () => {
    const month = monthKey(now);
    const totals = {};
    data.transactions.filter((x) => x.status === 'paid' && x.net > 0 && monthKey(x.ts) === month && (x.orgId || x.mentorId)).forEach((x) => { const p = x.orgId ? `org:${x.orgId}` : `mentor:${x.mentorId}`; totals[p] = (totals[p] || 0) + x.net; });
    let n = 0;
    for (const [payee, amount] of Object.entries(totals)) {
      const ex = data.payouts.find((p) => p.payee === payee && p.month === month);
      if (ex?.status === 'paid') continue;
      await saveRow('payouts', { ...(ex || {}), payee, month, amount, status: 'pending' }, 'payout.generate', `${payee} · ${month}`);
      n++;
    }
    window.alert(t('adm.f.generated', { n }));
  };

  const txCols = [
    { key: 'ts', label: t('adm.date'), render: (x) => fmtDate(x.ts, { dateStyle: 'medium', timeStyle: 'short' }), csv: (x) => new Date(x.ts).toISOString() },
    { key: 'titleS', label: t('adm.f.item'), render: (x) => <div className="max-w-[240px]"><p className="truncate text-ink-900">{x.titleS}</p><p className="text-xs text-ink-500">{x.userName}</p></div> },
    { key: 'kind', label: t('adm.type'), render: (x) => <Badge color={{ pro: 'brand', event: 'gold', contract: 'green', lesson: 'violet' }[x.kind]}>{t(`adm.kind.${x.kind}`)}</Badge>, csv: (x) => x.kind },
    { key: 'gross', label: t('adm.f.gross'), render: (x) => fmtSum(x.gross) },
    { key: 'fee', label: t('adm.f.fee'), render: (x) => <span><b>{fmtSum(x.fee)}</b> <span className="text-xs text-ink-400">{pct(x.gross ? x.fee / x.gross : 0)}</span></span>, csv: (x) => x.fee },
    { key: 'net', label: t('adm.f.net'), render: (x) => fmtSum(x.net || 0) },
    { key: 'method', label: t('adm.f.method'), render: (x) => x.method || '—' },
    { key: 'status', label: t('adm.status'), render: (x) => <StatusBadge s={x.status} /> }
  ];
  const pCols = [
    { key: 'payeeName', label: t('adm.f.payee'), render: (p) => <div><p className="font-medium text-ink-900">{p.payeeName}</p><p className="text-xs text-ink-500">{p.payee.startsWith('org') ? t('adm.org') : t('adm.f.mentor')}</p></div> },
    { key: 'month', label: t('adm.month') },
    { key: 'amount', label: t('adm.amount'), render: (p) => <b>{fmtSum(p.amount)}</b> },
    { key: 'status', label: t('adm.status'), render: (p) => <StatusBadge s={p.status} /> },
    { key: 'paidAt', label: t('adm.f.paidAt'), render: (p) => (p.paidAt ? fmtDate(p.paidAt) : '—'), csv: (p) => (p.paidAt ? new Date(p.paidAt).toISOString().slice(0, 10) : '') }
  ];
  const pending = data.payouts.filter((p) => p.status === 'pending');

  return (
    <div>
      <AdminTitle title={t('adm.nav.finance')} sub={t('adm.f.sub')} action={<Select value={period} onChange={setPeriod} options={Object.keys(PERIODS).map((p) => ({ value: p, label: t(`adm.period.${p}`) }))} />} />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Wallet} label={t('adm.f.gross')} value={fmtSum(k.gross)} hint={t('adm.f.nTx', { n: k.n })} tone="brand" />
        <Kpi icon={Percent} label={t('adm.f.revenue')} value={fmtSum(k.fee)} hint={`${pct(k.gross ? k.fee / k.gross : 0)} ${t('adm.f.takeRate')}`} tone="green" />
        <Kpi icon={HandCoins} label={t('adm.f.partners')} value={fmtSum(k.net)} hint={t('adm.f.partnersHint')} tone="gold" />
        <Kpi icon={RotateCcw} label={t('adm.f.refunds')} value={fmtSum(k.refunds)} tone="red" />
      </div>
      <Tabs value={tab} onChange={(v) => setParams({ tab: v })} items={[
        { value: 'summary', label: t('adm.f.summary') },
        { value: 'tx', label: t('adm.f.tx'), count: data.transactions.length },
        { value: 'payouts', label: t('adm.f.payouts'), count: pending.length, alert: pending.length > 0 }
      ]} />

      {tab === 'summary' && (
        <div className="grid gap-4 xl:grid-cols-3">
          <ChartCard className="xl:col-span-2" title={t('adm.ov.revChart')} sub={t('adm.ov.revChartSub')} legend={<Legend items={series.map((s, i) => ({ label: s.label, color: SERIES_COLORS[i], value: fmtSum(monthly.reduce((a, m) => a + m.values[s.key], 0)) }))} />}
            table={{ head: [t('adm.month'), ...series.map((s) => s.label)], rows: monthly.map((m) => [m.label, ...KINDS.map((kk) => fmtSum(m.values[kk]))]) }}>
            <StackedBars data={monthly} series={series} />
          </ChartCard>
          <ChartCard title={t('adm.f.byMethod')} table={{ head: [t('adm.f.method'), t('adm.f.gross')], rows: methods.map((m) => [m.label, fmtSum(m.value)]) }}>
            <HBars items={methods} />
          </ChartCard>
          <ChartCard className="xl:col-span-3" title={t('adm.f.volume')} sub={t('adm.f.volumeSub')} table={{ head: [t('adm.month'), t('adm.f.gross')], rows: monthly.map((m) => [m.label, fmtSum(m.gross)]) }}>
            <LineChart data={monthly.map((m) => ({ label: m.label, value: m.gross }))} format={(v) => `${fmtSum(v)} so'm`} width={1000} height={240} />
          </ChartCard>
        </div>
      )}

      {tab === 'tx' && (
        <DataTable rows={txRows} columns={txCols} searchKeys={['titleS', 'userName', 'method']} exportName="transactions"
          filters={<>
            <Select value={fKind} onChange={setFKind} options={[{ value: '', label: `${t('adm.type')}: ${t('common.all')}` }, ...KINDS.map((kk) => ({ value: kk, label: t(`adm.kind.${kk}`) }))]} />
            <Select value={fStatus} onChange={setFStatus} options={[{ value: '', label: `${t('adm.status')}: ${t('common.all')}` }, { value: 'paid', label: t('adm.st.paid') }, { value: 'refunded', label: t('adm.st.refunded') }]} />
          </>}
          actions={can('finance.refund') ? (x) => x.status === 'paid' && <IconBtn icon={Undo2} tone="red" title={t('adm.f.refund')} onClick={() => refund(x)} /> : undefined} />
      )}

      {tab === 'payouts' && (
        <DataTable rows={payoutRows} columns={pCols} searchKeys={['payeeName', 'month']} exportName="payouts"
          filters={<Select value={fPayout} onChange={setFPayout} options={[{ value: '', label: `${t('adm.status')}: ${t('common.all')}` }, { value: 'pending', label: t('adm.st.pending') }, { value: 'paid', label: t('adm.st.paid') }]} />}
          toolbar={can('finance.payouts') && <Button size="sm" variant="outline" onClick={generate}><Calculator className="h-4 w-4" />{t('adm.f.generate')}</Button>}
          actions={can('finance.payouts') ? (p) => p.status === 'pending' && <Button size="sm" variant="outline" onClick={() => markPaid(p)}><CheckCircle2 className="h-4 w-4 text-emerald-600" />{t('adm.f.markPaid')}</Button> : undefined} />
      )}
    </div>
  );
}
