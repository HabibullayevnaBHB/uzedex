import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Trash2, Sparkles, ShieldCheck, Globe, UserX, Cpu } from 'lucide-react';
import { Button, Card, PageHeader, Badge } from '../components/ui';
import { useI18n, LANGS } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { aiMode } from '../lib/ai';
import { isFirebaseConfigured } from '../lib/firebase';

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const { user, deleteAccount, logout } = useAuth();
  const { loadDemo, exportData, wipe, notes } = useData();
  const nav = useNavigate();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const run = async (k, fn, done) => { setBusy(k); setMsg(''); try { await fn(); if (done) setMsg(done); } catch (e) { console.error(e); setMsg(e?.code?.includes('recent-login') ? t('auth.err.recent') : t('common.error')); } finally { setBusy(''); } };

  return (
    <div className="max-w-3xl">
      <PageHeader title={t('settings.title')} />
      <div className="space-y-4">
        <Card className="p-5">
          <h2 className="font-semibold text-ink-900">{t('settings.account')}</h2>
          <div className="mt-3 flex items-center gap-3">
            {user?.photoURL ? <img src={user.photoURL} alt="" className="h-12 w-12 rounded-full" referrerPolicy="no-referrer" /> : <div className="flex h-12 w-12 items-center justify-center rounded-full bg-ink-900 text-lg font-bold text-gold-400">{(user?.displayName || user?.email || '?')[0].toUpperCase()}</div>}
            <div><p className="font-medium text-ink-900">{user?.displayName}</p><p className="text-sm text-ink-500">{user?.email}</p></div>
            <Badge className="ml-auto">{user?.provider === 'google.com' ? 'Google' : user?.provider === 'demo' ? t('auth.demoBadge') : 'Email'}</Badge>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-ink-900"><Globe className="h-4 w-4" />{t('settings.language')}</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {LANGS.map((l) => <button key={l.code} onClick={() => setLang(l.code)} className={`rounded-lg border px-3 py-2.5 text-sm font-medium ${lang === l.code ? 'border-ink-900 bg-ink-900 text-white' : 'border-ink-200 text-ink-700 hover:bg-ink-50'}`}>{l.label}</button>)}
          </div>
          <p className="mt-2 text-xs text-ink-500">{t('settings.languageHint')}</p>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-ink-900"><Cpu className="h-4 w-4" />{t('settings.system')}</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex justify-between"><span className="text-ink-600">Firebase</span><Badge color={isFirebaseConfigured ? 'green' : 'gold'}>{isFirebaseConfigured ? t('settings.connected') : t('settings.demoLocal')}</Badge></li>
            <li className="flex justify-between"><span className="text-ink-600">AI (Gemini)</span><Badge color={aiMode() === 'offline' ? 'gold' : 'green'}>{aiMode() === 'offline' ? t('ai.mode.offline') : aiMode() === 'proxy' ? 'Proxy (Cloud Function)' : t('settings.connected')}</Badge></li>
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold text-ink-900">{t('settings.data')}</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" loading={busy === 'demo'} onClick={() => run('demo', loadDemo, t('settings.demoLoaded'))}><Sparkles className="h-4 w-4" />{t('settings.loadDemo')}</Button>
            <Button variant="outline" onClick={exportData} disabled={!notes.length}><Download className="h-4 w-4" />{t('settings.export')}</Button>
            <Button variant="ghost" className="text-red-600 hover:bg-red-50" loading={busy === 'wipe'} onClick={() => confirm(t('settings.wipeConfirm')) && run('wipe', wipe, t('settings.wiped'))}><Trash2 className="h-4 w-4" />{t('settings.wipe')}</Button>
          </div>
          {msg && <p className="mt-3 text-sm text-ink-600">{msg}</p>}
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 font-semibold text-ink-900"><ShieldCheck className="h-4 w-4 text-emerald-600" />{t('settings.privacy')}</h2>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-ink-600">
            {[1, 2, 3, 4].map((i) => <li key={i}>{t(`settings.privacy${i}`)}</li>)}
          </ul>
        </Card>

        <Card className="border-red-100 p-5">
          <h2 className="font-semibold text-red-700">{t('settings.danger')}</h2>
          <p className="mt-1 text-sm text-ink-500">{t('settings.deleteText')}</p>
          <Button variant="danger" className="mt-3" loading={busy === 'del'} onClick={() => confirm(t('settings.deleteConfirm')) && run('del', async () => { await wipe(); await deleteAccount(); nav('/'); })}><UserX className="h-4 w-4" />{t('settings.delete')}</Button>
          <Button variant="ghost" className="ml-2 mt-3" onClick={async () => { await logout(); nav('/'); }}>{t('nav.logout')}</Button>
        </Card>
      </div>
    </div>
  );
}
