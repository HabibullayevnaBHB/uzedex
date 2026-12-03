import { Globe } from 'lucide-react';
import { LANGS, useI18n } from '../i18n';

export default function LangSwitch({ dark = false }) {
  const { lang, setLang } = useI18n();
  return (
    <div className={`inline-flex items-center gap-1 rounded-lg border p-0.5 ${dark ? 'border-white/20' : 'border-ink-200 bg-white'}`}>
      <Globe className={`mx-1 h-4 w-4 ${dark ? 'text-white/70' : 'text-ink-400'}`} />
      {LANGS.map((l) => (
        <button key={l.code} onClick={() => setLang(l.code)} title={l.label}
          className={`rounded-md px-2 py-1 text-xs font-semibold transition ${lang === l.code ? (dark ? 'bg-white text-ink-900' : 'bg-ink-900 text-white') : dark ? 'text-white/80 hover:bg-white/10' : 'text-ink-500 hover:bg-ink-100'}`}>
          {l.short}
        </button>
      ))}
    </div>
  );
}
