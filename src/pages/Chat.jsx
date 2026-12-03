import { useEffect, useRef, useState } from 'react';
import { Send, Mic, Trash2, BookOpen, Bot, User as UserIcon } from 'lucide-react';
import { Button, Card, PageHeader, Badge } from '../components/ui';
import { useI18n, LOCALE } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { ragAnswer, LIMITS } from '../lib/ai';
import { createRecognizer, speechSupported } from '../lib/speech';

function renderAnswer(text) {
  // Light formatting: **bold**, bullet lines, [n] citations.
  return text.split('\n').map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*|\[\d+\])/g).map((p, j) => {
      if (/^\*\*.+\*\*$/.test(p)) return <b key={j}>{p.slice(2, -2)}</b>;
      if (/^\[\d+\]$/.test(p)) return <span key={j} className="mx-0.5 rounded bg-brand-50 px-1 text-xs font-semibold text-brand-700">{p}</span>;
      return p;
    });
    return <p key={i} className={line.trim().match(/^[-•*]\s/) ? 'pl-2' : ''}>{parts}</p>;
  });
}

export default function Chat() {
  const { t, lang, fmtDate } = useI18n();
  const { user } = useAuth();
  const { retrieve, notes } = useData();
  const key = `uzedex.${user?.uid}.chat`;
  const [msgs, setMsgs] = useState(() => { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } });
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const endRef = useRef(null);
  const recRef = useRef(null);

  useEffect(() => { localStorage.setItem(key, JSON.stringify(msgs.slice(-40))); endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs, key]);

  const ask = async (question) => {
    const text = (question ?? q).trim();
    if (!text || busy) return;
    setQ('');
    const history = msgs.slice(-LIMITS.MAX_HISTORY_TURNS * 2).map((m) => ({ role: m.role, text: m.text }));
    setMsgs((m) => [...m, { role: 'user', text, ts: Date.now() }]);
    setBusy(true);
    try {
      const hits = await retrieve(text);
      const sources = hits.map((h) => ({ ...h.note, score: h.score }));
      const answer = await ragAnswer(text, sources, history, lang);
      // Show only the sources the answer actually cites (keeps original [n] numbering).
      const cited = new Set([...answer.matchAll(/\[(\d+)\]/g)].map((x) => Number(x[1])));
      const shown = sources.map((s, i) => ({ id: s.id, n: i + 1, title: s.title, createdAt: s.createdAt, score: s.score })).filter((s) => !cited.size || cited.has(s.n));
      setMsgs((m) => [...m, { role: 'model', text: answer, ts: Date.now(), sources: shown }]);
    } catch (e) {
      console.error(e);
      setMsgs((m) => [...m, { role: 'model', text: t('chat.error'), ts: Date.now(), error: true }]);
    } finally { setBusy(false); }
  };

  const voice = () => {
    if (listening) { recRef.current?.stop(); return; }
    const r = createRecognizer({ lang: LOCALE[lang], continuous: false, interim: true, onText: (x) => x && setQ(x), onFinal: (x) => setQ(x), onEnd: () => setListening(false) });
    recRef.current = r; setListening(true); try { r.start(); } catch { setListening(false); }
  };

  const suggestions = [t('chat.s1'), t('chat.s2'), t('chat.s3')];

  return (
    <div className="flex h-[calc(100vh-11rem)] flex-col lg:h-[calc(100vh-7rem)]">
      <PageHeader title={t('chat.title')} subtitle={t('chat.subtitle', { n: notes.length })}
        action={msgs.length > 0 && <Button variant="ghost" size="sm" onClick={() => setMsgs([])}><Trash2 className="h-4 w-4" />{t('chat.clear')}</Button>} />
      <Card className="flex min-h-0 flex-1 flex-col">
        <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {msgs.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-ink-900"><Bot className="h-7 w-7 text-gold-400" /></div>
              <p className="mt-4 font-serif text-xl font-bold text-ink-900">{t('chat.emptyTitle')}</p>
              <p className="mt-1 max-w-md text-sm text-ink-500">{t('chat.emptyText')}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {suggestions.map((s) => <button key={s} onClick={() => ask(s)} className="rounded-full border border-ink-200 bg-white px-3 py-1.5 text-sm text-ink-700 hover:bg-ink-50">{s}</button>)}
              </div>
            </div>
          )}
          {msgs.map((m, i) => (
            <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${m.role === 'user' ? 'bg-brand-100 text-brand-700' : 'bg-ink-900 text-gold-400'}`}>{m.role === 'user' ? <UserIcon className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${m.role === 'user' ? 'bg-brand-600 text-white' : m.error ? 'bg-red-50 text-red-700' : 'bg-ink-50 text-ink-800'}`}>
                <div className="space-y-1">{m.role === 'user' ? m.text : renderAnswer(m.text)}</div>
                {m.sources?.length > 0 && (
                  <div className="mt-3 border-t border-ink-200 pt-2">
                    <p className="flex items-center gap-1 text-xs font-semibold text-ink-500"><BookOpen className="h-3.5 w-3.5" />{t('chat.sources', { n: m.sources.length })}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {m.sources.map((s, j) => <Badge key={s.id} className="bg-white">[{s.n ?? j + 1}] {s.title} · {fmtDate(s.createdAt, { day: 'numeric', month: 'short' })} · {Math.round(s.score * 100)}%</Badge>)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <div className="flex gap-3"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-ink-900 text-gold-400"><Bot className="h-4 w-4" /></div><div className="flex items-center gap-1 rounded-2xl bg-ink-50 px-4 py-3">{[0, 1, 2].map((d) => <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-ink-400" style={{ animationDelay: `${d * 0.15}s` }} />)}</div></div>}
          <div ref={endRef} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); ask(); }} className="flex items-center gap-2 border-t border-ink-100 p-3">
          {speechSupported && <button type="button" onClick={voice} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${listening ? 'border-red-200 bg-red-50 text-red-600' : 'border-ink-200 text-ink-500 hover:bg-ink-50'}`} aria-label="voice"><Mic className="h-4 w-4" /></button>}
          <input className="h-10 flex-1 rounded-lg border border-ink-200 px-3 text-sm focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('chat.placeholder')} />
          <Button type="submit" disabled={!q.trim() || busy} className="h-10 w-10 !px-0"><Send className="h-4 w-4" /></Button>
        </form>
      </Card>
      <p className="mt-2 text-center text-xs text-ink-400">{t('chat.disclaimer')}</p>
    </div>
  );
}
