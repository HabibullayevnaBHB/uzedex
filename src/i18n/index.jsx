import { createContext, useContext, useEffect, useState } from 'react';
import uz from './uz';
import ru from './ru';
import en from './en';
import * as hub from './hub';
import * as adm from './admin';

export const DICTS = { uz: { ...uz, ...hub.uz, ...adm.uz }, ru: { ...ru, ...hub.ru, ...adm.ru }, en: { ...en, ...hub.en, ...adm.en } };
export const LANGS = [
  { code: 'uz', label: "O'zbekcha", short: 'UZ' },
  { code: 'ru', label: 'Русский', short: 'RU' },
  { code: 'en', label: 'English', short: 'EN' }
];
export const LOCALE = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-US' };

const Ctx = createContext(null);
const UZ_MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'];
const UZ_WEEKDAYS = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];

function initialLang() {
  try {
    const saved = localStorage.getItem('uzedex.lang');
    if (saved && DICTS[saved]) return saved;
  } catch { /* ignore */ }
  const nav = (navigator.language || 'uz').slice(0, 2);
  return DICTS[nav] ? nav : 'uz';
}

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(initialLang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (l) => { setLangState(l); try { localStorage.setItem('uzedex.lang', l); } catch { /* ignore */ } };
  const t = (key, vars) => {
    let s = DICTS[lang][key] ?? DICTS.en[key] ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v);
    return s;
  };
  const fmtDate = (ts, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => {
    const d = new Date(ts);
    if (lang !== 'uz') return opts.timeStyle ? d.toLocaleString(LOCALE[lang], opts) : d.toLocaleDateString(LOCALE[lang], opts);
    // Browsers render uz-UZ inconsistently ("2026 M12 1"), so Uzbek dates are formatted by hand.
    let s = `${d.getDate()}-${UZ_MONTHS[d.getMonth()]}`;
    if (opts.year || opts.dateStyle) s += ` ${d.getFullYear()}`;
    if (opts.timeStyle) s += `, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    return s;
  };
  const fmtWeekday = (d) => (lang === 'uz' ? UZ_WEEKDAYS[d.getDay()] : d.toLocaleDateString(LOCALE[lang], { weekday: 'short' }));
  // tr() picks the current language from multilingual data objects {uz, ru, en}
  const tr = (v) => (v && typeof v === 'object' ? v[lang] ?? v.en ?? v.uz : v ?? '');
  return <Ctx.Provider value={{ lang, setLang, t, tr, fmtDate, fmtWeekday }}>{children}</Ctx.Provider>;
}

export const useI18n = () => useContext(Ctx);
