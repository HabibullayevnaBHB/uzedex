import { useState } from 'react';
import { Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { ShieldCheck, Lock, Mail, Info } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import { isFirebaseConfigured } from '../../lib/firebase';
import { Button, Field, inputCls } from '../../components/ui';
import LangSwitch from '../../components/LangSwitch';

export default function AdminLogin() {
  const { session, login } = useAdmin();
  const { t } = useI18n();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  if (session) return <Navigate to={loc.state?.from || '/admin'} replace />;

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try { await login(email.trim(), pw); nav(loc.state?.from || '/admin', { replace: true }); }
    catch (ex) { setErr(t(`adm.login.err.${['notstaff', 'blocked'].includes(ex.code) ? ex.code : 'bad'}`)); }
    finally { setBusy(false); }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4 py-10">
      <div className="absolute right-4 top-4"><LangSwitch dark /></div>
      <div className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gold-400 text-ink-950"><ShieldCheck className="h-7 w-7" /></div>
          <h1 className="mt-4 font-serif text-2xl font-bold text-white">{t('adm.login.title')}</h1>
          <p className="mt-1 text-sm text-ink-300">{t('adm.login.subtitle')}</p>
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 shadow-xl">
          <Field label={t('auth.email')}><div className="relative"><Mail className="absolute left-3 top-3 h-4 w-4 text-ink-300" /><input type="email" required autoComplete="username" className={`${inputCls} pl-9`} value={email} onChange={(e) => setEmail(e.target.value)} /></div></Field>
          <Field label={t('auth.password')}><div className="relative"><Lock className="absolute left-3 top-3 h-4 w-4 text-ink-300" /><input type="password" required autoComplete="current-password" className={`${inputCls} pl-9`} value={pw} onChange={(e) => setPw(e.target.value)} /></div></Field>
          {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
          <Button type="submit" className="w-full" loading={busy}>{t('adm.login.btn')}</Button>
          {isFirebaseConfigured && err && <p className="rounded-lg bg-ink-50 p-3 text-xs text-ink-600">{t('adm.login.fbHint')}</p>}
          {!isFirebaseConfigured && (
            <div className="rounded-lg bg-ink-50 p-3 text-xs text-ink-600">
              <p className="mb-1 flex items-center gap-1 font-semibold text-ink-800"><Info className="h-3.5 w-3.5" />{t('adm.login.demo')}</p>
              <p>Super admin: <code>admin@uzedex.uz</code> / <code>Uzedex@2026</code></p>
              <p>{t('adm.login.demoStaff')}: <code>moderator@uzedex.uz</code>, <code>finance@uzedex.uz</code> / <code>Demo@2026</code></p>
            </div>
          )}
        </form>
        <p className="mt-4 text-center text-sm"><Link to="/" className="text-ink-300 hover:text-white">← {t('adm.toSite')}</Link></p>
      </div>
    </div>
  );
}
