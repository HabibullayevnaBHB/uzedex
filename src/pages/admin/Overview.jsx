import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, UserPlus, Activity, Crown, TrendingUp, Wallet, Percent, Clock, ShieldAlert, Flag, FileWarning, ChevronRight } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { fmtSum } from '../../lib/commerce';
import { Card } from '../../components/ui';
import { StackedBars, LineChart, Donut, HBars, Legend, SERIES_COLORS, short } from '../../components/admin/Charts';
import { ChartCard, Kpi, AdminTitle } from './parts';
import { lastMonths, monthKey, DAY } from './util';

export const KINDS = ['pro', 'event', 'contract', 'lesson'];

export default function Overview() {
  const { data, settings, can } = useAdmin();
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const now = Date.now();

  const m = useMemo(() => {
    const users = data.users || [];
    const tx = (data.transactions || []).filter((x) => x.status === 'paid');
    const months = lastMonths(12, lang);
    const byMonth = months.map((mo) => ({ label: mo.label, key: mo.key, values: Object.fromEntries(KINDS.map((k) => [k, 0])) }));
    const idx = Object.fromEntries(months.map((mo, i) => [mo.key, i]));
    tx.forEach((x) => { const i = idx[monthKey(x.ts)]; if (i != null) byMonth[i].values[x.kind] = (byMonth[i].values[x.kind] || 0) + (x.fee || 0); });
    const growth = months.map((mo) => ({ label: mo.label, value: users.filter((u) => (u.createdAt || 0) < mo.end).length }));
    const share = KINDS.map((k) => ({ key: k, value: byMonth.reduce((a, b) => a + b.values[k], 0) }));
    const thisM = byMonth[11], prevM = byMonth[10];
    const sum = (o) => KINDS.reduce((a, k) => a + o.values[k], 0);
    const revThis = sum(thisM), revPrev = sum(prevM);
    const grossThis = tx.filter((x) => monthKey(x.ts) === thisM.key).reduce((a, b) => a + b.gross, 0);
    const proM = users.filter((u) => u.plan === 'pro_month' && u.status !== 'blocked').length;
    const proY = users.filter((u) => u.plan === 'pro_year' && u.status !== 'blocked').length;
    const orgFee = {};
    tx.filter((x) => x.orgId).forEach((x) => { orgFee[x.orgId] = (orgFee[x.orgId] || 0) + x.fee; });
    const topOrgs = Object.entries(orgFee).map(([id, v]) => ({ label: data.orgs.find((o) => o.id === id)?.name || id, value: v })).sort((a, b) => b.value - a.value).slice(0, 6);
    const pendingListings = ['lessons', 'internships', 'events', 'teams'].reduce((a, c) => a + (data[c] || []).filter((x) => x.status === 'pending' && !x.deleted).length, 0);
    const openReports = (data.reports || []).filter((r) => r.status === 'open').length;
    const pendingPayouts = (data.payouts || []).filter((p) => p.status === 'pending');
    const expiring = (data.contracts || []).filter((c) => c.status === 'active' && c.end && c.end - now < 30 * DAY);
    const pendingContracts = (data.contracts || []).filter((c) => c.status === 'pending').length;
    return {
      total: users.length, new7: users.filter((u) => now - (u.createdAt || 0) < 7 * DAY).length,
      active: users.filter((u) => now - (u.lastActive || 0) < 30 * DAY).length, pro: proM + proY,
      mrr: proM * settings.proMonth + Math.round((proY * settings.proYear) / 12),
      revThis, revPrev, grossThis, byMonth, growth, share, topOrgs, pendingListings, openReports,
      pendingPayouts: pendingPayouts.reduce((a, b) => a + b.amount, 0), pendingPayoutsN: pendingPayouts.length, expiring, pendingContracts,
      plans: [{ label: 'Free', value: users.length - proM - proY }, { label: 'Pro · ' + t('adm.monthly'), value: proM }, { label: 'Pro · ' + t('adm.yearly'), value: proY }]
    };
  }, [data, settings, lang, now, t]);

  const delta = m.revPrev ? Math.round(((m.revThis - m.revPrev) / m.revPrev) * 100) : 0;
  const series = KINDS.map((k) => ({ key: k, label: t(`adm.kind.${k}`) }));
  const year = m.share.reduce((a, b) => a + b.value, 0);
  const go = (to, perm) => (can(perm) ? () => nav(to) : undefined);

  const alerts = [
    { n: m.pendingListings, icon: ShieldAlert, label: t('adm.ov.pendingListings'), to: '/admin/content', perm: 'content.moderate' },
    { n: m.openReports, icon: Flag, label: t('adm.ov.openReports'), to: '/admin/content?tab=reports', perm: 'content.moderate' },
    { n: m.pendingPayoutsN, icon: Clock, label: t('adm.ov.pendingPayouts', { sum: fmtSum(m.pendingPayouts) }), to: '/admin/finance?tab=payouts', perm: 'finance.payouts' },
    { n: m.expiring.length, icon: FileWarning, label: t('adm.ov.expiring'), to: '/admin/contracts', perm: 'contracts.manage' },
    { n: m.pendingContracts, icon: FileWarning, label: t('adm.ov.pendingContracts'), to: '/admin/contracts', perm: 'contracts.manage' }
  ].filter((a) => a.n > 0 && can(a.perm));

  return (
    <div>
      <AdminTitle title={t('adm.ov.title')} sub={t('adm.ov.sub')} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={Users} label={t('adm.ov.users')} value={m.total} hint={t('adm.ov.usersHint', { n: m.active })} tone="brand" onClick={go('/admin/users', 'users.view')} />
        <Kpi icon={UserPlus} label={t('adm.ov.new7')} value={`+${m.new7}`} tone="green" />
        <Kpi icon={Crown} label={t('adm.ov.pro')} value={m.pro} hint={`${Math.round((m.pro / Math.max(1, m.total)) * 100)}% ${t('adm.ov.conv')}`} tone="gold" />
        <Kpi icon={TrendingUp} label="MRR" value={fmtSum(m.mrr)} hint={t('adm.ov.mrrHint')} tone="violet" />
        <Kpi icon={Percent} label={t('adm.ov.revThis')} value={fmtSum(m.revThis)} hint={`${delta >= 0 ? '▲' : '▼'} ${Math.abs(delta)}% ${t('adm.ov.vsPrev')}`} tone="green" onClick={go('/admin/finance', 'finance.view')} />
        <Kpi icon={Wallet} label={t('adm.ov.gross')} value={fmtSum(m.grossThis)} hint={t('adm.ov.grossHint')} />
        <Kpi icon={Clock} label={t('adm.ov.payouts')} value={fmtSum(m.pendingPayouts)} hint={t('adm.ov.payoutsHint', { n: m.pendingPayoutsN })} tone="gold" />
        <Kpi icon={Activity} label={t('adm.ov.active')} value={m.active} hint={`${Math.round((m.active / Math.max(1, m.total)) * 100)}% ${t('adm.ov.ofAll')}`} />
      </div>

      {alerts.length > 0 && (
        <Card className="mt-4 divide-y divide-ink-50">
          <p className="px-4 pt-3 text-xs font-semibold uppercase tracking-wide text-ink-500">{t('adm.ov.attention')}</p>
          {alerts.map((a) => (
            <button key={a.label} onClick={() => nav(a.to)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-ink-50">
              <a.icon className="h-4 w-4 text-amber-600" /><span className="flex-1 text-ink-800">{a.label}</span><b className="rounded-full bg-amber-100 px-2 text-amber-900">{a.n}</b><ChevronRight className="h-4 w-4 text-ink-300" />
            </button>
          ))}
        </Card>
      )}

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <ChartCard className="xl:col-span-2" title={t('adm.ov.revChart')} sub={t('adm.ov.revChartSub')}
          legend={<Legend items={series.map((s, i) => ({ label: s.label, color: SERIES_COLORS[i] }))} />}
          table={{ head: [t('adm.month'), ...series.map((s) => s.label), 'Σ'], rows: m.byMonth.map((r) => [r.label, ...KINDS.map((k) => fmtSum(r.values[k])), fmtSum(KINDS.reduce((a, k) => a + r.values[k], 0))]) }}>
          <StackedBars data={m.byMonth} series={series} />
        </ChartCard>
        <ChartCard title={t('adm.ov.share')} sub={t('adm.ov.shareSub')} table={{ head: [t('adm.source'), t('adm.amount')], rows: m.share.map((s) => [t(`adm.kind.${s.key}`), fmtSum(s.value)]) }}>
          <Donut items={m.share.map((s) => ({ label: t(`adm.kind.${s.key}`), value: s.value }))} center={short(year)} sub={t('adm.ov.year')} />
        </ChartCard>
        <ChartCard className="xl:col-span-2" title={t('adm.ov.growth')} sub={t('adm.ov.growthSub')} table={{ head: [t('adm.month'), t('adm.ov.users')], rows: m.growth.map((g) => [g.label, g.value]) }}>
          <LineChart data={m.growth} />
        </ChartCard>
        <ChartCard title={t('adm.ov.plans')} table={{ head: [t('adm.plan'), t('adm.count')], rows: m.plans.map((p) => [p.label, p.value]) }}>
          <Donut items={m.plans} center={String(m.total)} sub={t('adm.ov.users')} />
        </ChartCard>
        <ChartCard className="xl:col-span-3" title={t('adm.ov.topOrgs')} sub={t('adm.ov.topOrgsSub')} table={{ head: [t('adm.org'), t('adm.commission')], rows: m.topOrgs.map((o) => [o.label, fmtSum(o.value)]) }}>
          <HBars items={m.topOrgs} />
        </ChartCard>
      </div>
    </div>
  );
}
