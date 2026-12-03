import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Mic, Library, MessagesSquare, Layers, Network, Briefcase, FlaskConical, Settings, LogOut, WifiOff, Sparkles, Cpu, MoreHorizontal, Download, Video, GraduationCap, CalendarDays, Users, UserRound, Crown, Building2, ShieldCheck, Megaphone, X } from 'lucide-react';
import { useHub } from '../context/HubContext';
import Logo from './Logo';
import LangSwitch from './LangSwitch';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { aiMode } from '../lib/ai';

export const NAV = [
  { to: '/app', icon: LayoutDashboard, key: 'nav.dashboard', end: true, group: 'learn' },
  { to: '/app/lecture', icon: Mic, key: 'nav.lecture', group: 'learn' },
  { to: '/app/notes', icon: Library, key: 'nav.notes', group: 'learn' },
  { to: '/app/chat', icon: MessagesSquare, key: 'nav.chat', group: 'learn' },
  { to: '/app/flashcards', icon: Layers, key: 'nav.flashcards', group: 'learn' },
  { to: '/app/graph', icon: Network, key: 'nav.graph', group: 'learn' },
  { to: '/app/mentors', icon: Video, key: 'nav.mentors', group: 'grow' },
  { to: '/app/teams', icon: Users, key: 'nav.teams', group: 'grow' },
  { to: '/app/events', icon: CalendarDays, key: 'nav.events', group: 'grow' },
  { to: '/app/internships', icon: GraduationCap, key: 'nav.internships', group: 'career' },
  { to: '/app/career', icon: Briefcase, key: 'nav.career', group: 'career' },
  { to: '/app/profile', icon: UserRound, key: 'nav.profile', group: 'career' },
  { to: '/app/pro', icon: Crown, key: 'nav.pro', group: 'more' },
  { to: '/app/partner', icon: Building2, key: 'nav.partner', group: 'more' },
  { to: '/app/ml', icon: FlaskConical, key: 'nav.ml', group: 'more' },
  { to: '/app/settings', icon: Settings, key: 'nav.settings', group: 'more' }
];
const MOBILE = ['/app', '/app/lecture', '/app/notes', '/app/chat'];

function useOnline() {
  const [on, setOn] = useState(navigator.onLine);
  useEffect(() => {
    const a = () => setOn(true), b = () => setOn(false);
    window.addEventListener('online', a); window.addEventListener('offline', b);
    return () => { window.removeEventListener('online', a); window.removeEventListener('offline', b); };
  }, []);
  return on;
}

function useInstallPrompt() {
  const [evt, setEvt] = useState(null);
  useEffect(() => {
    const h = (e) => { e.preventDefault(); setEvt(e); };
    window.addEventListener('beforeinstallprompt', h);
    return () => window.removeEventListener('beforeinstallprompt', h);
  }, []);
  return evt ? () => { evt.prompt(); setEvt(null); } : null;
}

export default function Layout() {
  const { t, tr } = useI18n();
  const { user, logout, demo } = useAuth();
  const { stats } = useData();
  const { isPro, announcements, maintenance } = useHub();
  const role = user?.role || 'student';
  const isStaff = ['superadmin', 'admin', 'moderator', 'finance', 'support'].includes(role);
  const canPartner = isStaff || role === 'hr';
  const visible = (n) => n.to !== '/app/partner' || canPartner;
  const [hiddenAnn, setHiddenAnn] = useState(() => { try { return JSON.parse(sessionStorage.getItem('uzedex.hiddenAnn')) || []; } catch { return []; } });
  const ann = announcements.find((a) => !hiddenAnn.includes(a.id));
  const online = useOnline();
  const install = useInstallPrompt();
  const nav = useNavigate();
  const [more, setMore] = useState(false);
  const mode = aiMode();

  const link = ({ isActive }) => `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-white/10 text-white' : 'text-ink-200 hover:bg-white/5 hover:text-white'}`;

  return (
    <div className="min-h-screen bg-[#f7f8fa]">
      {/* Sidebar (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink-900 lg:flex">
        <div className="px-5 py-5"><Logo light /></div>
        <nav className="flex-1 overflow-y-auto px-3 pb-3">
          {['learn', 'grow', 'career', 'more'].map((g) => (
            <div key={g} className="mb-2">
              <p className="px-3 pb-1 pt-3 text-[10px] font-semibold uppercase tracking-wider text-ink-400">{t(`nav.group.${g}`)}</p>
              {NAV.filter((n) => n.group === g && visible(n)).map((n) => (
                <NavLink key={n.to} to={n.to} end={n.end} className={link}>
                  <n.icon className="h-[18px] w-[18px]" />
                  <span className="flex-1">{t(n.key)}</span>
                  {n.to === '/app/flashcards' && stats.due.length > 0 && <span className="rounded-full bg-gold-400 px-2 text-xs font-bold text-ink-950">{stats.due.length}</span>}
                  {n.to === '/app/pro' && isPro && <span className="rounded bg-gold-400 px-1.5 text-[10px] font-bold text-ink-950">ON</span>}
                </NavLink>
              ))}
            </div>
          ))}
          {isStaff && (
            <NavLink to="/admin" className="mt-2 flex items-center gap-3 rounded-lg border border-gold-400/40 px-3 py-2 text-sm font-semibold text-gold-400 hover:bg-white/5">
              <ShieldCheck className="h-[18px] w-[18px]" />{t('adm.panel')}
            </NavLink>
          )}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            {user?.photoURL ? <img src={user.photoURL} alt="" className="h-9 w-9 rounded-full" referrerPolicy="no-referrer" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-400 font-bold text-ink-950">{(user?.displayName || user?.email || '?')[0].toUpperCase()}</div>}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{user?.displayName || t('common.student')} {isPro && <span className="ml-1 rounded bg-gold-400 px-1 text-[10px] font-bold text-ink-950">PRO</span>}</p>
              <p className="truncate text-xs text-ink-300">{user?.email}</p>
            </div>
            <button onClick={async () => { await logout(); nav('/'); }} className="rounded-lg p-2 text-ink-300 hover:bg-white/10 hover:text-white" title={t('nav.logout')}><LogOut className="h-4 w-4" /></button>
          </div>
        </div>
      </aside>

      {/* Top bar */}
      <header className="sticky top-0 z-20 border-b border-ink-100 bg-white/90 backdrop-blur lg:pl-64">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="lg:hidden"><Logo /></div>
          <div className="hidden items-center gap-2 lg:flex">
            <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium ${mode === 'offline' ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
              {mode === 'offline' ? <Cpu className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              {mode === 'offline' ? t('ai.mode.offline') : t('ai.mode.online')}
            </span>
            {demo && <span className="rounded-md bg-ink-100 px-2 py-1 text-xs font-medium text-ink-600">{t('auth.demoBadge')}</span>}
          </div>
          <div className="flex items-center gap-2">
            {!online && <span className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700"><WifiOff className="h-3.5 w-3.5" />{t('common.offline')}</span>}
            {install && <button onClick={install} className="hidden items-center gap-1 rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs font-medium text-ink-700 hover:bg-ink-50 sm:inline-flex"><Download className="h-3.5 w-3.5" />{t('common.install')}</button>}
            <LangSwitch />
          </div>
        </div>
      </header>

      {ann && (
        <div className={`lg:pl-64 ${ann.level === 'warning' ? 'bg-amber-50 text-amber-900' : 'bg-brand-50 text-brand-900'}`}>
          <div className="flex items-start gap-2 px-4 py-2 text-sm sm:px-6">
            <Megaphone className="mt-0.5 h-4 w-4 shrink-0" />
            <p className="flex-1"><b>{tr(ann.title)}</b>{tr(ann.body) ? ` — ${tr(ann.body)}` : ''}</p>
            <button onClick={() => { const n = [...hiddenAnn, ann.id]; setHiddenAnn(n); sessionStorage.setItem('uzedex.hiddenAnn', JSON.stringify(n)); }} aria-label="close"><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}
      <main className="px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pl-[calc(16rem+1.5rem)]">
        <div className="mx-auto max-w-6xl">{maintenance && !isStaff ? (
          <div className="mx-auto mt-16 max-w-md rounded-xl border border-amber-200 bg-amber-50 p-8 text-center"><p className="font-serif text-xl font-bold text-amber-900">{t('adm.maint.title')}</p><p className="mt-2 text-sm text-amber-800">{t('adm.maint.text')}</p></div>
        ) : <Outlet />}</div>
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-100 bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        <div className="grid grid-cols-5">
          {NAV.filter((n) => MOBILE.includes(n.to)).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-brand-600' : 'text-ink-400'}`}>
              <n.icon className="h-5 w-5" />{t(n.key)}
            </NavLink>
          ))}
          <button onClick={() => setMore(true)} className="relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium text-ink-400">
            <MoreHorizontal className="h-5 w-5" />{t('nav.more')}
            {stats.due.length > 0 && <span className="absolute right-4 top-1 h-2 w-2 rounded-full bg-gold-400" />}
          </button>
        </div>
      </nav>
      {more && (
        <div className="fixed inset-0 z-40 bg-ink-950/40 lg:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="grid max-h-[70vh] grid-cols-3 gap-2 overflow-y-auto">
              {NAV.filter((n) => !MOBILE.includes(n.to) && visible(n)).map((n) => (
                <NavLink key={n.to} to={n.to} onClick={() => setMore(false)} className="flex flex-col items-center gap-1 rounded-xl border border-ink-100 p-3 text-xs font-medium text-ink-700">
                  <n.icon className="h-5 w-5 text-ink-500" />{t(n.key)}
                </NavLink>
              ))}
              <button onClick={async () => { await logout(); nav('/'); }} className="flex flex-col items-center gap-1 rounded-xl border border-ink-100 p-3 text-xs font-medium text-red-600"><LogOut className="h-5 w-5" />{t('nav.logout')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
