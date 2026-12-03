import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, User, Info } from 'lucide-react';
import Logo from '../components/Logo';
import LangSwitch from '../components/LangSwitch';
import { Button, Field, inputCls } from '../components/ui';
import { useI18n } from '../i18n';
import { useAuth, authErrorKey } from '../context/AuthContext';

const GoogleIcon = () => (
  <svg className="h-5 w-5" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
);

export default function Auth({ mode }) {
  const { t } = useI18n();
  const { signIn, signUp, signInGoogle, resetPassword, demo } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);
  const isSignup = mode === 'signup';

  const run = async (fn) => {
    setErr(''); setInfo(''); setBusy(true);
    try { await fn(); nav('/app'); } catch (e) { console.error(e); setErr(t(authErrorKey(e))); } finally { setBusy(false); }
  };

  const submit = (e) => {
    e.preventDefault();
    if (isSignup && form.password.length < 6) return setErr(t('auth.err.weak'));
    run(() => (isSignup ? signUp(form.email, form.password, form.name) : signIn(form.email, form.password)));
  };

  const reset = async () => {
    if (!form.email) return setErr(t('auth.err.email'));
    try { await resetPassword(form.email); setInfo(t('auth.resetSent')); } catch (e) { setErr(t(authErrorKey(e))); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-ink-900 p-10 lg:flex">
        <Link to="/"><Logo light /></Link>
        <div>
          <p className="font-serif text-3xl font-bold leading-snug text-white">{t('auth.quote')}</p>
          <p className="mt-4 text-ink-300">{t('auth.quoteSub')}</p>
        </div>
        <p className="text-xs text-ink-400">Uzcareer × MarkMind</p>
      </div>
      <div className="flex flex-col px-4 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:invisible"><Logo /></Link>
          <LangSwitch />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
          <h1 className="font-serif text-3xl font-bold text-ink-900">{isSignup ? t('auth.signupTitle') : t('auth.loginTitle')}</h1>
          <p className="mt-2 text-sm text-ink-500">{isSignup ? t('auth.signupSub') : t('auth.loginSub')}</p>

          {demo && (
            <div className="mt-5 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              <Info className="h-4 w-4 shrink-0" /><span>{t('auth.demoNotice')}</span>
            </div>
          )}

          <Button variant="outline" size="lg" className="mt-6 w-full" onClick={() => run(signInGoogle)} disabled={busy}>
            <GoogleIcon />{t('auth.google')}
          </Button>
          <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-ink-300"><span className="h-px flex-1 bg-ink-100" />{t('auth.or')}<span className="h-px flex-1 bg-ink-100" /></div>

          <form onSubmit={submit} className="space-y-4">
            {isSignup && (
              <Field label={t('auth.name')}>
                <div className="relative"><User className="absolute left-3 top-3 h-4 w-4 text-ink-300" /><input required className={`${inputCls} pl-9`} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={t('auth.namePh')} autoComplete="name" /></div>
              </Field>
            )}
            <Field label={t('auth.email')}>
              <div className="relative"><Mail className="absolute left-3 top-3 h-4 w-4 text-ink-300" /><input required type="email" className={`${inputCls} pl-9`} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="talaba@example.com" autoComplete="email" /></div>
            </Field>
            <Field label={t('auth.password')}>
              <div className="relative"><Lock className="absolute left-3 top-3 h-4 w-4 text-ink-300" /><input required type="password" minLength={6} className={`${inputCls} pl-9`} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" autoComplete={isSignup ? 'new-password' : 'current-password'} /></div>
            </Field>
            {err && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{err}</p>}
            {info && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{info}</p>}
            <Button type="submit" size="lg" className="w-full" loading={busy}>{isSignup ? t('auth.signup') : t('auth.login')}</Button>
          </form>
          {!isSignup && !demo && <button onClick={reset} className="mt-3 self-start text-sm text-brand-600 hover:underline">{t('auth.forgot')}</button>}
          <p className="mt-6 text-sm text-ink-500">
            {isSignup ? t('auth.haveAccount') : t('auth.noAccount')}{' '}
            <Link to={isSignup ? '/login' : '/signup'} className="font-semibold text-brand-600 hover:underline">{isSignup ? t('auth.login') : t('auth.signup')}</Link>
          </p>
          {isSignup && <p className="mt-4 text-xs text-ink-400">{t('auth.terms')}</p>}
        </div>
      </div>
    </div>
  );
}
