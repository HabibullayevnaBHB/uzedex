import { useState } from 'react';
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, UserCog, KeyRound, Building2, FileSignature, Wallet, ShieldAlert, Megaphone, ScrollText, Settings, LogOut, Menu, X, ArrowLeft, RefreshCw } from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { useI18n } from '../../i18n';
import LangSwitch from '../../components/LangSwitch';
import { Spinner, Card } from '../../components/ui';
import { roleLabel } from './util';

export const ADMIN_NAV = [
  { to: '/admin', end: true, key: 'adm.nav.overview', icon: LayoutDashboard, perm: 'dashboard.view' },
  { to: '/admin/users', key: 'adm.nav.users', icon: Users, perm: 'users.view' },
  { to: '/admin/staff', key: 'adm.nav.staff', icon: UserCog, perm: 'staff.manage' },
  { to: '/admin/roles', key: 'adm.nav.roles', icon: KeyRound, perm: 'roles.manage' },
  { to: '/admin/orgs', key: 'adm.nav.orgs', icon: Building2, perm: 'orgs.manage' },
  { to: '/admin/contracts', key: 'adm.nav.contracts', icon: FileSignature, perm: 'contracts.manage' },
  { to: '/admin/finance', key: 'adm.nav.finance', icon: Wallet, perm: 'finance.view' },
  { to: '/admin/content', key: 'adm.nav.content', icon: ShieldAlert, perm: 'content.moderate' },
  { to: '/admin/announcements', key: 'adm.nav.announcements', icon: Megaphone, perm: 'announcements.manage' },
  { to: '/admin/audit', key: 'adm.nav.audit', icon: ScrollText, perm: 'audit.view' },
  { to: '/admin/settings', key: 'adm.nav.settings', icon: Settings, perm: 'settings.manage' }
];

export default function AdminLayout() {
  const { session, data, logout, can, roles, load, loading } = useAdmin();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const go = useNavigate();
  const signOut = async () => { go('/admin/login', { replace: true }); await logout(); };
  if (!session) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;

  const items = ADMIN_NAV.filter((n) => can(n.perm));
  const link = ({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-white/10 text-white' : 'text-ink-200 hover:bg-white/5 hover:text-white'}`;
  const nav = (
    <nav className="flex-1 overflow-y-auto px-3 pb-3">
      {items.map((n) => <NavLink key={n.to} to={n.to} end={n.end} className={link} onClick={() => setOpen(false)}><n.icon className="h-[18px] w-[18px]" />{t(n.key)}</NavLink>)}
      <NavLink to="/app" className="mt-4 flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-300 hover:bg-white/5 hover:text-white"><ArrowLeft className="h-[18px] w-[18px]" />{t('adm.toSite')}</NavLink>
    </nav>
  );
  const brand = (
    <div className="flex items-center gap-2 px-5 py-5">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <div><p className="font-serif text-lg font-bold leading-none text-white">Uzedex</p><p className="text-[10px] font-semibold uppercase tracking-wider text-gold-400">{t('adm.console')}</p></div>
    </div>
  );
  const who = (
    <div className="border-t border-white/10 p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gold-400 font-bold text-ink-950">{(session.name || session.email)[0].toUpperCase()}</div>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-white">{session.name}</p><p className="truncate text-xs text-gold-400">{roleLabel(t, roles, session.role)}</p></div>
        <button onClick={signOut} className="rounded-lg p-2 text-ink-300 hover:bg-white/10 hover:text-white" title={t('nav.logout')} aria-label={t('nav.logout')}><LogOut className="h-4 w-4" /></button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-ink-950 lg:flex">{brand}{nav}{who}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-ink-950/50" />
          <aside className="absolute inset-y-0 left-0 flex w-64 flex-col bg-ink-950" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pr-3">{brand}<button onClick={() => setOpen(false)} className="p-2 text-ink-300" aria-label="close"><X className="h-5 w-5" /></button></div>
            {nav}{who}
          </aside>
        </div>
      )}
      <header className="sticky top-0 z-20 border-b border-ink-100 bg-white/90 backdrop-blur lg:pl-60">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button className="rounded-lg p-2 text-ink-600 hover:bg-ink-100 lg:hidden" onClick={() => setOpen(true)} aria-label="menu"><Menu className="h-5 w-5" /></button>
            <span className="rounded-md bg-ink-900 px-2 py-1 text-xs font-semibold text-gold-400">{t('adm.panel')}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={load} className="rounded-lg p-2 text-ink-500 hover:bg-ink-100" title={t('adm.refresh')} aria-label={t('adm.refresh')}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></button>
            <LangSwitch />
          </div>
        </div>
      </header>
      <main className="px-4 pb-16 pt-6 sm:px-6 lg:pl-[calc(15rem+1.5rem)]">
        <div className="mx-auto max-w-7xl">{data ? <Outlet /> : <div className="flex min-h-[50vh] items-center justify-center"><Spinner className="h-8 w-8" /></div>}</div>
      </main>
    </div>
  );
}

// Route-level permission guard
export function Need({ perm, children }) {
  const { can } = useAdmin();
  const { t } = useI18n();
  if (can(perm)) return children;
  return <Card className="mx-auto mt-10 max-w-md p-8 text-center"><p className="font-serif text-lg font-bold text-ink-900">{t('adm.noAccess')}</p><p className="mt-1 text-sm text-ink-500">{t('adm.noAccessText', { perm })}</p></Card>;
}
