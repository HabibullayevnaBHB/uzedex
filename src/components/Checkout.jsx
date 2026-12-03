import { useState } from 'react';
import { CreditCard, CheckCircle2, Lock } from 'lucide-react';
import { Modal, Button, inputCls } from './ui';
import { useI18n } from '../i18n';
import { fmtSum } from '../lib/commerce';

const METHODS = ['Payme', 'Click', 'Uzcard / Humo'];

// Demo checkout. In production: create an invoice on the server (Payme / Click merchant API)
// and confirm via their webhook before granting access.
export default function Checkout({ open, onClose, title, amount, original, note, onPay, successText }) {
  const { t } = useI18n();
  const [method, setMethod] = useState(METHODS[0]);
  const [card, setCard] = useState('8600 1234 5678 9012');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const close = () => { setDone(false); setBusy(false); onClose(); };
  const submit = async () => {
    setBusy(true);
    await new Promise((r) => setTimeout(r, 900));
    await onPay(method);
    setBusy(false); setDone(true);
  };

  return (
    <Modal open={open} onClose={close} title={done ? t('pay.success') : t('pay.title')}>
      {done ? (
        <div className="flex flex-col items-center py-6 text-center">
          <CheckCircle2 className="h-12 w-12 text-emerald-600" />
          <p className="mt-3 font-semibold text-ink-900">{successText || t('pay.successText')}</p>
          <Button className="mt-5" onClick={close}>{t('common.done')}</Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-lg bg-ink-50 p-4">
            <p className="text-sm text-ink-500">{title}</p>
            <p className="mt-1 text-2xl font-bold text-ink-900">
              {amount === 0 ? t('common.free') : `${fmtSum(amount)} ${t('career.sum')}`}
              {original > amount && <span className="ml-2 text-base font-normal text-ink-400 line-through">{fmtSum(original)}</span>}
            </p>
            {note && <p className="mt-1 text-xs text-ink-500">{note}</p>}
          </div>
          {amount > 0 && (
            <>
              <div className="grid grid-cols-3 gap-2">
                {METHODS.map((m) => <button key={m} onClick={() => setMethod(m)} className={`rounded-lg border px-2 py-2.5 text-sm font-semibold ${method === m ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 text-ink-700'}`}>{m}</button>)}
              </div>
              <div className="relative"><CreditCard className="absolute left-3 top-3 h-4 w-4 text-ink-300" /><input className={`${inputCls} pl-9`} value={card} onChange={(e) => setCard(e.target.value)} /></div>
              <p className="flex items-center gap-1.5 text-xs text-ink-400"><Lock className="h-3.5 w-3.5" />{t('pay.demo')}</p>
            </>
          )}
          <Button size="lg" className="w-full" loading={busy} onClick={submit}>{amount === 0 ? t('pay.register') : t('pay.payBtn', { sum: fmtSum(amount) })}</Button>
        </div>
      )}
    </Modal>
  );
}
