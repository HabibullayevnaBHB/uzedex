import { useEffect, useState } from 'react';
import { Save, Database, Download, AlertTriangle } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { isFirebaseConfigured } from '../../lib/firebase';
import { fmtSum } from '../../lib/commerce';
import { Button, Card, Field, inputCls } from '../../components/ui';
import { AdminTitle } from './parts';

// Platform settings: prices, commission rates (contracts capped at 20%), Free-plan limits, feature flags.
const PCT = ['eventCommission', 'lessonCommission', 'tierBasic', 'tierStandard', 'tierPremium', 'proLessonDiscount'];

export default function SettingsPage() {
  const { settings, saveSettings, reseed, data } = useAdmin();
  const { t } = useI18n();
  const [v, setV] = useState(settings);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setV(settings), [settings]);
  const set = (k, val) => setV((x) => ({ ...x, [k]: val }));

  const save = async (e) => {
    e.preventDefault(); setMsg('');
    for (const k of ['tierBasic', 'tierStandard', 'tierPremium']) if (v[k] > 0.2) return setMsg(t('adm.c.rateMax'));
    if (v.eventCommission > 0.5 || v.lessonCommission > 0.5) return setMsg(t('adm.s.rateErr'));
    setBusy(true);
    const changed = Object.fromEntries(Object.entries(v).filter(([k, val]) => settings[k] !== val));
    await saveSettings(changed);
    setBusy(false); setMsg(t('profile.saved'));
  };
  const backup = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), settings, ...data }, null, 2)], { type: 'application/json' }));
    a.download = `uzedex-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };

  const num = (k, label, hint) => (
    <Field label={label}>
      <div className="relative">
        <input type="number" min="0" step={PCT.includes(k) ? 0.5 : k.startsWith('pro') ? 1000 : 1} className={`${inputCls} pr-12`} value={PCT.includes(k) ? Math.round(v[k] * 1000) / 10 : v[k]} onChange={(e) => set(k, PCT.includes(k) ? Number(e.target.value) / 100 : Number(e.target.value))} />
        <span className="absolute right-3 top-2.5 text-sm text-ink-400">{PCT.includes(k) ? '%' : k.startsWith('pro') ? "so'm" : ''}</span>
      </div>
      {hint && <span className="mt-1 block text-xs text-ink-400">{hint}</span>}
    </Field>
  );
  const flag = (k, label, hint) => (
    <label className="flex items-start gap-3 rounded-lg border border-ink-100 p-3">
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-ink-900" checked={!!v[k]} onChange={(e) => set(k, e.target.checked)} />
      <span><span className="block text-sm font-medium text-ink-900">{label}</span><span className="text-xs text-ink-500">{hint}</span></span>
    </label>
  );

  return (
    <div>
      <AdminTitle title={t('adm.nav.settings')} sub={t('adm.s.sub')} />
      <form onSubmit={save} className="space-y-4">
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-ink-900">{t('adm.s.prices')}</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            {num('proMonth', `Pro · ${t('adm.monthly')}`)}{num('proYear', `Pro · ${t('adm.yearly')}`, t('adm.s.yearHint', { pct: Math.round((1 - v.proYear / (v.proMonth * 12 || 1)) * 100) }))}{num('proLessonDiscount', t('adm.s.proDiscount'))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="mb-1 font-semibold text-ink-900">{t('adm.s.commissions')}</h3>
          <p className="mb-3 text-xs text-ink-500">{t('adm.s.commissionsHint', { sum: fmtSum(100000 * v.eventCommission) })}</p>
          <div className="grid gap-4 sm:grid-cols-3">
            {num('eventCommission', t('adm.s.event'))}{num('lessonCommission', t('adm.s.lesson'))}<div />
            {num('tierBasic', `${t('adm.o.tier')}: Basic`)}{num('tierStandard', `${t('adm.o.tier')}: Standard`)}{num('tierPremium', `${t('adm.o.tier')}: Premium`, t('adm.s.max20'))}
          </div>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-ink-900">{t('adm.s.limits')}</h3>
          <div className="grid gap-4 sm:grid-cols-3">{num('freeCvAnalyses', t('adm.s.freeCv'))}{num('freeTeams', t('adm.s.freeTeams'))}{num('freeAiNotes', t('adm.s.freeNotes'))}</div>
        </Card>
        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-ink-900">{t('adm.s.flags')}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {flag('registrationOpen', t('adm.s.regOpen'), t('adm.s.regOpenHint'))}
            {flag('maintenance', t('adm.s.maint'), t('adm.s.maintHint'))}
          </div>
        </Card>
        <div className="flex items-center gap-3">
          <Button type="submit" loading={busy}><Save className="h-4 w-4" />{t('common.save')}</Button>
          {msg && <span className="text-sm text-ink-600">{msg}</span>}
        </div>
      </form>

      <Card className="mt-6 p-5">
        <h3 className="mb-1 font-semibold text-ink-900">{t('adm.s.data')}</h3>
        <p className="mb-3 text-sm text-ink-500">{t('adm.s.dataHint')}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={backup}><Download className="h-4 w-4" />{t('adm.s.backup')}</Button>
          <Button variant="outline" onClick={async () => { if (window.confirm(t('adm.s.reseedConfirm'))) { try { await reseed(); setMsg(t('adm.s.reseeded')); } catch (e) { setMsg(`${t('common.error')} (${e.code || e.message})`); } } }}><Database className="h-4 w-4" />{t('adm.s.reseed')}</Button>
        </div>
        {isFirebaseConfigured && <p className="mt-3 flex items-center gap-1 text-xs text-amber-700"><AlertTriangle className="h-3.5 w-3.5" />{t('adm.s.fbNote')}</p>}
      </Card>
    </div>
  );
}
