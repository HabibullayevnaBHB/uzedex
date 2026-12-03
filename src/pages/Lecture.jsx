import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, Square, Ear, EarOff, ShieldCheck, Loader2, Check, RotateCcw, AlertTriangle, Keyboard } from 'lucide-react';
import { Button, Card, PageHeader, Badge, CAT_COLOR, inputCls } from '../components/ui';
import { useI18n, LOCALE } from '../i18n';
import { useData } from '../context/DataContext';
import { transcribeAudio, enrichNote, aiOnline, LIMITS } from '../lib/ai';
import { createRecognizer, speechSupported, recorderSupported, WAKE_WORDS, STOP_WORDS, containsAny, beep } from '../lib/speech';
import { CATEGORIES } from '../ml/classifier';

const SECS = LIMITS.RECORD_SECONDS;

export default function Lecture() {
  const { t, lang } = useI18n();
  const { createNote, classifier } = useData();
  const nav = useNavigate();
  const [consent, setConsent] = useState(() => localStorage.getItem('uzedex.consent') === '1');
  const [wake, setWake] = useState(false);
  const [phase, setPhase] = useState('idle'); // idle | recording | processing | review | saved
  const [step, setStep] = useState('');
  const [left, setLeft] = useState(SECS);
  const [live, setLive] = useState('');
  const [interim, setInterim] = useState('');
  const [draft, setDraft] = useState(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const wakeRef = useRef(null);
  const liveRef = useRef(null);
  const recRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const canvasRef = useRef(null);
  const rafRef = useRef(null);
  const liveTextRef = useRef('');
  const phaseRef = useRef('idle');
  const wakeOnRef = useRef(false);
  phaseRef.current = phase;
  wakeOnRef.current = wake;

  useEffect(() => { localStorage.setItem('uzedex.consent', consent ? '1' : '0'); }, [consent]);

  // ---------- Wake-word listener ----------
  const startWake = () => {
    if (!speechSupported || wakeRef.current) return;
    const r = createRecognizer({
      lang: LOCALE[lang],
      onText: (txt) => { if (containsAny(txt, WAKE_WORDS)) triggerFromWake(); },
      onFinal: (txt) => { if (containsAny(txt, WAKE_WORDS)) triggerFromWake(); },
      onEnd: () => { wakeRef.current = null; if (wakeOnRef.current && phaseRef.current === 'idle') setTimeout(startWake, 300); },
      onError: (e) => { if (e === 'not-allowed') { setWake(false); setError(t('lecture.micDenied')); } }
    });
    wakeRef.current = r;
    try { r.start(); } catch { /* already started */ }
  };
  const stopWake = () => { const r = wakeRef.current; wakeRef.current = null; try { r?.abort(); } catch { /* ignore */ } };
  const triggerFromWake = () => { if (phaseRef.current === 'idle') { stopWake(); start(); } };

  useEffect(() => {
    if (wake && phase === 'idle') startWake(); else stopWake();
    return stopWake;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wake, phase, lang]);

  // ---------- Waveform ----------
  const drawWave = (analyser) => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext('2d');
    const buf = new Uint8Array(analyser.frequencyBinCount);
    const loop = () => {
      analyser.getByteTimeDomainData(buf);
      const w = (c.width = c.clientWidth * 2), h = (c.height = c.clientHeight * 2);
      ctx.clearRect(0, 0, w, h);
      const bars = 48, step = Math.floor(buf.length / bars);
      for (let i = 0; i < bars; i++) {
        let m = 0; for (let j = 0; j < step; j++) m = Math.max(m, Math.abs(buf[i * step + j] - 128));
        const bh = Math.max(4, (m / 128) * h * 1.6);
        ctx.fillStyle = '#0f2a4a';
        ctx.fillRect(i * (w / bars) + 2, (h - bh) / 2, w / bars - 4, bh);
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    loop();
  };

  // ---------- Recording ----------
  const start = async () => {
    if (!consent) { setError(t('lecture.needConsent')); return; }
    setError(''); setLive(''); setInterim(''); liveTextRef.current = ''; setDraft(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      streamRef.current = stream;
      beep();
      const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus') ? 'audio/webm;codecs=opus' : MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '';
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      chunksRef.current = [];
      rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data);
      rec.onstop = () => process(new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' }));
      rec.start(1000);
      recRef.current = rec;
      const actx = new (window.AudioContext || window.webkitAudioContext)();
      const an = actx.createAnalyser(); an.fftSize = 2048;
      actx.createMediaStreamSource(stream).connect(an);
      drawWave(an);
      // Live transcript (browser STT) — also used as offline fallback and to catch the "stop" voice command.
      const lr = createRecognizer({
        lang: LOCALE[lang],
        onText: setInterim,
        onFinal: (txt) => {
          if (containsAny(txt, STOP_WORDS)) { stop(); return; }
          liveTextRef.current += (liveTextRef.current ? ' ' : '') + txt.trim();
          setLive(liveTextRef.current);
        },
        onEnd: () => { if (phaseRef.current === 'recording' && liveRef.current) try { liveRef.current.start(); } catch { /* ignore */ } }
      });
      liveRef.current = lr;
      try { lr?.start(); } catch { /* ignore */ }
      setPhase('recording'); setLeft(SECS);
      const t0 = Date.now();
      timerRef.current = setInterval(() => {
        const l = SECS - Math.floor((Date.now() - t0) / 1000);
        setLeft(l);
        if (l <= 0) stop();
      }, 250);
    } catch (e) {
      console.error(e);
      setError(t('lecture.micDenied'));
    }
  };

  const stop = () => {
    clearInterval(timerRef.current);
    cancelAnimationFrame(rafRef.current);
    const lr = liveRef.current; liveRef.current = null; try { lr?.stop(); } catch { /* ignore */ }
    if (recRef.current?.state === 'recording') recRef.current.stop();
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    beep(660, 120);
  };

  useEffect(() => () => { stop(); stopWake(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const process = async (blob) => {
    setPhase('processing');
    // wait a moment so the last final browser-STT result lands
    await new Promise((r) => setTimeout(r, 600));
    let transcript = '';
    try {
      if (aiOnline()) { setStep('transcribe'); transcript = (await transcribeAudio(blob, lang)) || ''; }
    } catch (e) { console.warn('AI STT failed, using browser STT', e); }
    if (!transcript.trim()) transcript = liveTextRef.current;
    if (!transcript.trim()) { setText(''); setPhase('review'); setDraft({ manual: true }); return; }
    await enrichText(transcript);
  };

  const enrichText = async (transcript) => {
    setPhase('processing'); setStep('enrich');
    setText(transcript);
    const e = await enrichNote(transcript, { lang, classifier });
    setDraft(e);
    setPhase('review');
  };

  const save = async () => {
    setSaving(true);
    try {
      await createNote({ text: draft.cleanText || text, source: 'voice', title: draft.title, enriched: { ...draft, cleanText: draft.cleanText || text } });
      setPhase('saved');
    } finally { setSaving(false); }
  };

  const reset = () => { setPhase('idle'); setDraft(null); setText(''); setLive(''); setInterim(''); };
  const pct = ((SECS - left) / SECS) * 100;

  return (
    <div>
      <PageHeader title={t('lecture.title')} subtitle={t('lecture.subtitle')} />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <Card className="p-6">
            {phase === 'idle' && (
              <div className="flex flex-col items-center py-6 text-center">
                <button onClick={start} disabled={!recorderSupported} className="group relative flex h-36 w-36 items-center justify-center rounded-full bg-ink-900 text-white shadow-lg transition hover:bg-ink-800 disabled:opacity-40" aria-label={t('lecture.record')}>
                  {wake && <span className="pulse-ring absolute inset-0 rounded-full bg-brand-500" />}
                  <Mic className="relative h-12 w-12" />
                </button>
                <p className="mt-5 text-lg font-semibold text-ink-900">{t('lecture.record')}</p>
                <p className="mt-1 text-sm text-ink-500">{wake ? t('lecture.listening') : t('lecture.tapHint')}</p>
              </div>
            )}

            {phase === 'recording' && (
              <div className="flex flex-col items-center py-4">
                <div className="relative h-40 w-40">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="#e6eaf0" strokeWidth="6" />
                    <circle cx="50" cy="50" r="45" fill="none" stroke="#dc2626" strokeWidth="6" strokeDasharray={`${(pct / 100) * 283} 283`} strokeLinecap="round" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold tabular-nums text-ink-900">0:{String(Math.max(0, left)).padStart(2, '0')}</span>
                    <span className="flex items-center gap-1 text-xs font-semibold text-red-600"><span className="h-2 w-2 animate-pulse rounded-full bg-red-600" />REC</span>
                  </div>
                </div>
                <canvas ref={canvasRef} className="mt-4 h-14 w-full max-w-md" />
                <Button variant="danger" size="lg" className="mt-4" onClick={stop}><Square className="h-4 w-4" />{t('lecture.stop')}</Button>
                <p className="mt-2 text-xs text-ink-400">{t('lecture.stopHint')}</p>
                {(live || interim) && <p className="mt-4 w-full rounded-lg bg-ink-50 p-3 text-sm text-ink-700">{live} <span className="text-ink-400">{interim}</span></p>}
              </div>
            )}

            {phase === 'processing' && (
              <div className="flex flex-col items-center py-10">
                <Loader2 className="h-10 w-10 animate-spin text-brand-600" />
                <ul className="mt-6 space-y-2 text-sm">
                  {['transcribe', 'enrich'].map((s) => (
                    <li key={s} className={`flex items-center gap-2 ${step === s ? 'font-semibold text-ink-900' : 'text-ink-400'}`}>
                      {step === s ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}{t(`lecture.step.${s}`)}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {phase === 'review' && draft && (
              <div>
                {draft.manual ? (
                  <div>
                    <div className="mb-3 flex items-center gap-2 text-amber-700"><AlertTriangle className="h-4 w-4" /><p className="text-sm">{t('lecture.noSpeech')}</p></div>
                    <textarea className={`${inputCls} min-h-[140px]`} value={text} onChange={(e) => setText(e.target.value)} placeholder={t('lecture.typePh')} />
                    <div className="mt-3 flex gap-2"><Button onClick={() => enrichText(text)} disabled={text.trim().length < 10}>{t('lecture.process')}</Button><Button variant="ghost" onClick={reset}>{t('common.cancel')}</Button></div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between"><h2 className="font-semibold text-ink-900">{t('lecture.review')}</h2><Badge color={draft.engine === 'gemini' ? 'green' : 'gold'}>{draft.engine === 'gemini' ? 'Gemini AI' : t('ai.mode.offline')}</Badge></div>
                    <input className={`${inputCls} font-serif text-lg font-bold`} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
                    <div><p className="text-xs font-semibold uppercase tracking-wide text-ink-400">{t('notes.summary')}</p><textarea className={`${inputCls} mt-1`} rows={3} value={draft.summary} onChange={(e) => setDraft({ ...draft, summary: e.target.value })} /></div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select className="rounded-lg border border-ink-200 px-2 py-1 text-sm" value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                        {CATEGORIES.map((c) => <option key={c} value={c}>{t(`cat.${c}`)}</option>)}
                      </select>
                      {draft.tags?.map((tg) => <Badge key={tg} color="brand">#{tg}</Badge>)}
                      {draft.skills?.map((s) => <Badge key={s} color="green">{s}</Badge>)}
                    </div>
                    <details className="rounded-lg bg-ink-50 p-3 text-sm text-ink-700"><summary className="cursor-pointer font-medium">{t('lecture.fullText')}</summary><p className="mt-2 whitespace-pre-wrap">{draft.cleanText || text}</p></details>
                    <p className="text-sm text-ink-500">{t('lecture.cardsReady', { n: draft.flashcards?.length || 0 })}</p>
                    <div className="flex flex-wrap gap-2"><Button onClick={save} loading={saving}><Check className="h-4 w-4" />{t('common.save')}</Button><Button variant="ghost" onClick={reset}><RotateCcw className="h-4 w-4" />{t('lecture.discard')}</Button></div>
                  </div>
                )}
              </div>
            )}

            {phase === 'saved' && (
              <div className="flex flex-col items-center py-10 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50"><Check className="h-7 w-7 text-emerald-600" /></div>
                <p className="mt-4 text-lg font-semibold text-ink-900">{t('lecture.saved')}</p>
                <div className="mt-5 flex flex-wrap justify-center gap-2"><Button onClick={reset}><Mic className="h-4 w-4" />{t('lecture.another')}</Button><Button variant="outline" onClick={() => nav('/app/notes')}>{t('nav.notes')}</Button><Button variant="outline" onClick={() => nav('/app/chat')}>{t('nav.chat')}</Button></div>
              </div>
            )}

            {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            {!recorderSupported && <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">{t('lecture.noRecorder')}</p>}
          </Card>
        </div>

        <div className="space-y-4 lg:col-span-2">
          <Card className="p-5">
            <label className="flex cursor-pointer items-start gap-3">
              <input type="checkbox" className="mt-1 h-4 w-4 accent-ink-900" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span><span className="flex items-center gap-1.5 font-medium text-ink-900"><ShieldCheck className="h-4 w-4 text-emerald-600" />{t('lecture.consent')}</span><span className="mt-1 block text-sm text-ink-500">{t('lecture.consentText')}</span></span>
            </label>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between gap-3">
              <div><p className="flex items-center gap-1.5 font-medium text-ink-900">{wake ? <Ear className="h-4 w-4 text-brand-600" /> : <EarOff className="h-4 w-4 text-ink-400" />}{t('lecture.wakeMode')}</p><p className="mt-1 text-sm text-ink-500">{t('lecture.wakeText')}</p></div>
              <button onClick={() => { if (!consent) { setError(t('lecture.needConsent')); return; } setWake(!wake); }} disabled={!speechSupported || phase !== 'idle'} className={`relative h-6 w-11 shrink-0 rounded-full transition ${wake ? 'bg-brand-600' : 'bg-ink-200'} disabled:opacity-40`} role="switch" aria-checked={wake}>
                <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${wake ? 'left-[22px]' : 'left-0.5'}`} />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">{['«Yozib ol»', '«Запиши»', '«Record»'].map((w) => <Badge key={w}>{w}</Badge>)}</div>
            {!speechSupported && <p className="mt-3 text-xs text-amber-700">{t('lecture.noSpeech2')}</p>}
          </Card>
          <Card className="p-5">
            <p className="flex items-center gap-1.5 font-medium text-ink-900"><Keyboard className="h-4 w-4" />{t('lecture.howTitle')}</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-ink-600">
              {[1, 2, 3, 4].map((i) => <li key={i}>{t(`lecture.how${i}`)}</li>)}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  );
}
