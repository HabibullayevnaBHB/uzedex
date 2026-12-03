import { Link } from 'react-router-dom';
import { Mic, Brain, MessagesSquare, Layers, Briefcase, ShieldCheck, WifiOff, ArrowRight, GraduationCap, Building2, Users, CheckCircle2, Video } from 'lucide-react';
import Logo from '../components/Logo';
import LangSwitch from '../components/LangSwitch';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';

export default function Landing() {
  const { t } = useI18n();
  const { user } = useAuth();
  const features = [
    { icon: Mic, k: 'voice' }, { icon: Brain, k: 'enrich' }, { icon: MessagesSquare, k: 'rag' },
    { icon: Layers, k: 'srs' }, { icon: Briefcase, k: 'career' }, { icon: WifiOff, k: 'offline' },
    { icon: Video, k: 'mentors' }, { icon: GraduationCap, k: 'intern' }, { icon: Users, k: 'teams' }
  ];
  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      <header className="bg-ink-900">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Logo light />
          <div className="flex items-center gap-2">
            <LangSwitch dark />
            <Link to={user ? '/app' : '/login'} className="hidden rounded-lg px-3 py-2 text-sm font-medium text-white hover:bg-white/10 sm:block">{user ? t('land.open') : t('auth.login')}</Link>
          </div>
        </div>
        <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-2 lg:pb-24 lg:pt-16">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-gold-400/10 px-3 py-1 text-xs font-semibold text-gold-400">
              <GraduationCap className="h-3.5 w-3.5" /> {t('land.badge')}
            </span>
            <h1 className="mt-5 font-serif text-4xl font-bold leading-tight text-white sm:text-5xl">{t('land.title')}</h1>
            <p className="mt-5 max-w-xl text-lg text-ink-200">{t('land.subtitle')}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={user ? '/app' : '/signup'} className="inline-flex h-12 items-center gap-2 rounded-lg bg-gold-400 px-6 font-semibold text-ink-950 hover:bg-gold-500">{t('land.cta')}<ArrowRight className="h-4 w-4" /></Link>
              <Link to="/login" className="inline-flex h-12 items-center rounded-lg border border-white/20 px-6 font-medium text-white hover:bg-white/10">{t('auth.login')}</Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-300">
              {['land.p1', 'land.p2', 'land.p3'].map((k) => <span key={k} className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-gold-400" />{t(k)}</span>)}
            </div>
          </div>
          {/* Product preview */}
          <div className="relative">
            <div className="rounded-2xl border border-white/10 bg-white p-5 shadow-2xl">
              <div className="flex items-center gap-3 border-b border-ink-100 pb-4">
                <div className="relative flex h-12 w-12 items-center justify-center rounded-full bg-red-600 text-white"><span className="pulse-ring absolute inset-0 rounded-full bg-red-500" /><Mic className="relative h-5 w-5" /></div>
                <div><p className="text-sm font-semibold text-ink-900">«{t('lecture.wakeWord')}»</p><p className="text-xs text-ink-500">00:42 / 01:00</p></div>
              </div>
              <div className="mt-4 rounded-xl bg-ink-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{t('land.demoCardLabel')}</p>
                <p className="mt-1 font-serif text-lg font-bold text-ink-900">{t('land.demoTitle')}</p>
                <p className="mt-1 text-sm text-ink-600">{t('land.demoSummary')}</p>
                <div className="mt-3 flex gap-2"><span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">#SQL</span><span className="rounded-md bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-700">#Backend</span></div>
              </div>
              <div className="mt-3 rounded-xl border border-ink-100 p-4">
                <p className="text-sm text-ink-800"><b>AI:</b> {t('land.demoAnswer')} <span className="rounded bg-ink-100 px-1 text-xs">[1]</span></p>
              </div>
              <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50 p-3 text-sm"><span className="font-medium text-emerald-800">Junior Backend Developer</span><span className="font-bold text-emerald-700">82%</span></div>
            </div>
          </div>
        </section>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-serif text-3xl font-bold text-ink-900">{t('land.problemTitle')}</h2>
        <p className="mt-3 max-w-3xl text-ink-600">{t('land.problem')}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div key={f.k} className="rounded-xl border border-ink-100 bg-white p-6">
              <f.icon className="h-6 w-6 text-brand-600" />
              <h3 className="mt-4 font-semibold text-ink-900">{t(`land.f.${f.k}`)}</h3>
              <p className="mt-1.5 text-sm text-ink-500">{t(`land.f.${f.k}.d`)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-ink-100 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="font-serif text-3xl font-bold text-ink-900">{t('land.howTitle')}</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <li key={i}>
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-900 font-bold text-white">{i}</span>
                <p className="mt-3 font-semibold text-ink-900">{t(`land.how${i}`)}</p>
                <p className="mt-1 text-sm text-ink-500">{t(`land.how${i}.d`)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-serif text-3xl font-bold text-ink-900">{t('land.forTitle')}</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {[{ i: GraduationCap, k: 'students' }, { i: Building2, k: 'unis' }, { i: Users, k: 'employers' }].map(({ i: I, k }) => (
            <div key={k} className="rounded-xl border border-ink-100 bg-white p-6">
              <I className="h-6 w-6 text-gold-500" />
              <h3 className="mt-3 font-semibold text-ink-900">{t(`land.for.${k}`)}</h3>
              <p className="mt-1 text-sm text-ink-500">{t(`land.for.${k}.d`)}</p>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-2xl bg-ink-900 p-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-white"><ShieldCheck className="h-8 w-8 text-gold-400" /><p className="max-w-xl text-sm text-ink-200">{t('land.privacy')}</p></div>
          <Link to={user ? '/app' : '/signup'} className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-gold-400 px-5 font-semibold text-ink-950 hover:bg-gold-500">{t('land.cta')}<ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
      <footer className="border-t border-ink-100 py-6 text-center text-xs text-ink-400">© {new Date().getFullYear()} Uzedex · Uzcareer × MarkMind</footer>
    </div>
  );
}
