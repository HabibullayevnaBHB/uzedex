import { useState } from 'react';
import { Crown, Check, X, Receipt } from 'lucide-react';
import { Button, Card, PageHeader, Badge, Segmented } from '../components/ui';
import Checkout from '../components/Checkout';
import { useI18n } from '../i18n';
import { useHub } from '../context/HubContext';
import { PLANS, fmtSum, PRO_LESSON_DISCOUNT } from '../lib/commerce';

const FEATURES = [
  ['notes', true, true], ['aiNotes', 'free30', 'unlimited'], ['cv', 'free3', 'unlimited'], ['teams', 'free1', 'unlimited'],
  ['lessonDiscount', false, true], ['hrPriority', false, true], ['recordings', false, true], ['export', true, true]
];

export default function Pro() {
  const { t, tr, fmtDate } = useI18n();
  const { isPro, profile, upgrade, cancelPro, payments } = useHub();
  const [period, setPeriod] = useState('year');
  const [buy, setBuy] = useState(null);
  const plan = period === 'year' ? PLANS.pro_year : PLANS.pro_month;
  const cell = (v) => (v === true ? <Check className="mx-auto h-5 w-5 text-emerald-600" /> : v === false ? <X className="mx-auto h-5 w-5 text-ink-300" /> : <span className="text-sm text-ink-700">{t(`pro.v.${v}`, { pct: PRO_LESSON_DISCOUNT * 100 })}</span>);

  return (
    <div>
      <PageHeader title={t('pro.title')} subtitle={t('pro.subtitle')} />
      {isPro && (
        <Card className="mb-6 flex flex-col gap-3 border-gold-400/50 bg-amber-50/60 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3"><Crown className="h-8 w-8 text-gold-500" /><div><p className="font-semibold text-ink-900">{t('pro.active')}</p><p className="text-sm text-ink-600">{t('pro.until', { date: fmtDate(profile.planUntil) })}</p></div></div>
          <Button variant="ghost" onClick={cancelPro}>{t('pro.cancel')}</Button>
        </Card>
      )}
      <div className="mb-6 flex justify-center"><Segmented value={period} onChange={setPeriod} options={[{ value: 'month', label: t('pro.monthly') }, { value: 'year', label: t('pro.yearly') }]} /></div>
      <div className="mx-auto grid max-w-4xl gap-4 md:grid-cols-2">
        <Card className="p-6">
          <p className="font-semibold text-ink-900">Free</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">0 <span className="text-base font-normal text-ink-500">{t('career.sum')}</span></p>
          <p className="mt-1 text-sm text-ink-500">{t('pro.freeText')}</p>
          <Button variant="outline" className="mt-5 w-full" disabled>{isPro ? t('pro.basic') : t('pro.current')}</Button>
        </Card>
        <Card className="relative border-2 border-ink-900 p-6">
          {period === 'year' && <Badge color="gold" className="absolute right-4 top-4">{t('pro.save2')}</Badge>}
          <p className="flex items-center gap-1.5 font-semibold text-ink-900"><Crown className="h-4 w-4 text-gold-500" />Pro</p>
          <p className="mt-2 text-3xl font-bold text-ink-900">{fmtSum(plan.price)} <span className="text-base font-normal text-ink-500">{t('career.sum')} / {period === 'year' ? t('pro.year') : t('pro.month')}</span></p>
          <p className="mt-1 text-sm text-ink-500">{period === 'year' ? t('pro.perMonth', { sum: fmtSum(Math.round(plan.price / 12)) }) : t('pro.proText')}</p>
          <Button variant="gold" className="mt-5 w-full" onClick={() => setBuy(plan.id)}>{isPro ? t('pro.extend') : t('pro.upgrade')}</Button>
        </Card>
      </div>

      <Card className="mx-auto mt-6 max-w-4xl overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead><tr className="border-b border-ink-100 text-left"><th className="p-3 font-medium text-ink-500">{t('pro.feature')}</th><th className="p-3 text-center font-medium text-ink-500">Free</th><th className="p-3 text-center font-semibold text-ink-900">Pro</th></tr></thead>
          <tbody>{FEATURES.map(([k, f, p]) => <tr key={k} className="border-b border-ink-50"><td className="p-3 text-ink-800">{t(`pro.f.${k}`)}</td><td className="p-3 text-center">{cell(f)}</td><td className="p-3 text-center">{cell(p)}</td></tr>)}</tbody>
        </table>
      </Card>

      <div className="mx-auto mt-8 max-w-4xl">
        <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900"><Receipt className="h-4 w-4" />{t('pro.history')}</h2>
        {payments.length === 0 ? <p className="text-sm text-ink-500">{t('pro.noPayments')}</p> : (
          <Card className="divide-y divide-ink-100">
            {payments.map((p) => <div key={p.id} className="flex items-center justify-between gap-3 p-3 text-sm"><div className="min-w-0"><p className="truncate font-medium text-ink-900">{tr(p.title)}</p><p className="text-xs text-ink-500">{fmtDate(p.ts, { dateStyle: 'medium', timeStyle: 'short' })} · {p.method}</p></div><span className="whitespace-nowrap font-semibold text-ink-900">{fmtSum(p.gross)} {t('career.sum')}</span></div>)}
          </Card>
        )}
      </div>

      {buy && <Checkout open onClose={() => setBuy(null)} title={`Uzedex Pro — ${buy === 'pro_year' ? t('pro.yearly') : t('pro.monthly')}`} amount={PLANS[buy].price} successText={t('pro.welcome')} onPay={(m) => upgrade(buy, m)} />}
    </div>
  );
}
