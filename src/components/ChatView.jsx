import { useEffect, useRef, useState } from 'react';
import { Send, Flag } from 'lucide-react';
import { subscribeMessages, sendMessage, putShared, newId } from '../lib/store';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../i18n';

const COLORS = ['#1d54c4', '#c99a36', '#0f8a6a', '#8b3fd1', '#d14b3f', '#0e7490'];
const colorOf = (s) => COLORS[[...String(s)].reduce((a, c) => a + c.charCodeAt(0), 0) % COLORS.length];

// Telegram-style group chat. Real-time via Firestore onSnapshot (or BroadcastChannel in demo mode).
export default function ChatView({ roomId, className = '', compact = false }) {
  const { user } = useAuth();
  const { t, fmtDate } = useI18n();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [reported, setReported] = useState([]);
  const report = async (m) => { setReported((r) => [...r, m.id]); await putShared('reports', { id: newId(), ts: Date.now(), teamId: roomId, messageId: m.id, text: m.text, author: m.name, authorUid: m.uid, reporter: user.displayName || user.email, reason: 'inappropriate', status: 'open' }); };
  const endRef = useRef(null);

  useEffect(() => subscribeMessages(roomId, setMsgs), [roomId]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }); }, [msgs]);

  const send = async (e) => {
    e.preventDefault();
    const v = text.trim(); if (!v) return;
    setText('');
    await sendMessage(roomId, { uid: user.uid, name: user.displayName || user.email.split('@')[0], text: v });
  };

  let lastDay = '';
  return (
    <div className={`flex min-h-0 flex-col ${className}`}>
      <div className={`flex-1 space-y-2 overflow-y-auto bg-[#e9eef4] p-3 ${compact ? '' : 'sm:p-5'}`} style={{ backgroundImage: 'radial-gradient(rgba(15,42,74,.06) 1px, transparent 1px)', backgroundSize: '16px 16px' }}>
        {msgs.length === 0 && <p className="py-10 text-center text-sm text-ink-400">{t('teams.noMessages')}</p>}
        {msgs.map((m) => {
          const mine = m.uid === user.uid;
          const day = new Date(m.ts).toDateString();
          const sep = day !== lastDay; lastDay = day;
          return (
            <div key={m.id}>
              {sep && <div className="my-2 flex justify-center"><span className="rounded-full bg-ink-900/40 px-3 py-0.5 text-[11px] font-medium text-white">{fmtDate(m.ts, { day: 'numeric', month: 'long' })}</span></div>}
              <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] rounded-2xl px-3 py-1.5 text-sm shadow-sm ${mine ? 'rounded-br-md bg-[#d9f2c4] text-ink-900' : 'rounded-bl-md bg-white text-ink-900'}`}>
                  {!mine && <p className="text-xs font-semibold" style={{ color: colorOf(m.uid) }}>{m.name}</p>}
                  <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  <p className={`flex items-center justify-end gap-1.5 text-[10px] ${mine ? 'text-emerald-700/70' : 'text-ink-400'}`}>{!mine && (reported.includes(m.id) ? <span className="text-red-500">{t('teams.reported')}</span> : <button onClick={() => report(m)} title={t('teams.report')} className="opacity-50 hover:text-red-500 hover:opacity-100"><Flag className="h-3 w-3" /></button>)}{new Date(m.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{mine && ' ✓✓'}</p>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex items-center gap-2 border-t border-ink-100 bg-white p-2">
        <input className="h-10 flex-1 rounded-full border border-ink-200 px-4 text-sm focus:border-brand-400 focus:outline-none" value={text} onChange={(e) => setText(e.target.value)} placeholder={t('teams.write')} />
        <button className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-600 text-white disabled:opacity-40" disabled={!text.trim()} aria-label="send"><Send className="h-4 w-4" /></button>
      </form>
    </div>
  );
}
