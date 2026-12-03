import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Send, CheckCircle2, XCircle, Crown, FileText } from 'lucide-react';
import { Modal, Button, Badge, Spinner } from './ui';
import { useI18n } from '../i18n';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useHub } from '../context/HubContext';
import { analyzeCV } from '../lib/ai';
import { buildCvText, cvCompleteness } from '../lib/cv';
import { skillProfile } from '../ml/skills';

export function useVerifiedSkills() {
  const { notes, cards } = useData();
  const { profile } = useHub();
  return useMemo(() => {
    const sp = skillProfile(notes, cards);
    return [...new Set([...Object.entries(sp).filter(([, v]) => v >= 0.3).map(([s]) => s), ...(profile.extraSkills || [])])];
  }, [notes, cards, profile.extraSkills]);
}

export function ScoreRing({ score, size = 'h-20 w-20 text-xl' }) {
  const c = score >= 70 ? '#059669' : score >= 45 ? '#1d54c4' : '#c99a36';
  return (
    <div className={`relative ${size}`}>
      <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90"><circle cx="18" cy="18" r="15.9" fill="none" stroke="#e6eaf0" strokeWidth="3.5" /><circle cx="18" cy="18" r="15.9" fill="none" stroke={c} strokeWidth="3.5" strokeDasharray={`${score} 100`} strokeLinecap="round" /></svg>
      <span className="absolute inset-0 flex items-center justify-center font-bold text-ink-900">{score}%</span>
    </div>
  );
}

// target: { kind: 'internship'|'vacancy', id, title, org, orgId, skills }
export default function ApplyModal({ target, onClose }) {
  const { t, tr, lang } = useI18n();
  const { user } = useAuth();
  const { profile, apply, canAnalyze: canNow, countAnalysis, isPro, myApplications } = useHub();
  const [canAnalyze] = useState(canNow); // decided when the modal opens
  const skills = useVerifiedSkills();
  const [res, setRes] = useState(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const already = myApplications.some((a) => a.targetId === target?.id);
  const completeness = cvCompleteness(profile);

  useEffect(() => {
    if (!target || !canAnalyze) return;
    let alive = true;
    setRes(null); setSent(false);
    (async () => {
      const r = await analyzeCV(buildCvText(profile, user, skills), skills, { ...target, title: tr(target.title) }, lang);
      if (alive) { setRes(r); countAnalysis(); }
    })();
    return () => { alive = false; };
  }, [target?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const send = async () => { setBusy(true); await apply({ target, analysis: res }); setBusy(false); setSent(true); };

  return (
    <Modal open={!!target} onClose={onClose} title={target ? tr(target.title) : ''} wide>
      {!canAnalyze ? (
        <div className="py-6 text-center">
          <Crown className="mx-auto h-10 w-10 text-gold-500" />
          <p className="mt-3 font-semibold text-ink-900">{t('cv.limit')}</p>
          <Link to="/app/pro"><Button variant="gold" className="mt-4">{t('pro.upgrade')}</Button></Link>
        </div>
      ) : !res ? (
        <div className="flex items-center gap-3 py-10 text-ink-500"><Spinner />{t('cv.analyzing')}</div>
      ) : (
        <div className="space-y-5">
          {completeness < 60 && <div className="flex items-center gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900"><FileText className="h-4 w-4 shrink-0" />{t('cv.incomplete', { pct: completeness })} <Link to="/app/profile" className="font-semibold underline">{t('nav.profile')}</Link></div>}
          <div className="flex items-center gap-5">
            <ScoreRing score={res.score} />
            <div><p className="text-sm text-ink-500">{t('cv.fit')}</p><p className="font-semibold text-ink-900">{target.org}</p><Badge color={res.engine === 'gemini' ? 'green' : 'gold'} className="mt-1">{res.engine === 'gemini' ? 'Gemini AI' : t('ai.mode.offline')}</Badge></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><p className="text-sm font-semibold text-ink-900">{t('cv.strengths')}</p><ul className="mt-2 space-y-1">{(res.strengths || []).map((s, i) => <li key={i} className="flex gap-1.5 text-sm text-ink-700"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{s}</li>)}{!res.strengths?.length && <li className="text-sm text-ink-400">—</li>}</ul></div>
            <div><p className="text-sm font-semibold text-ink-900">{t('cv.gaps')}</p><ul className="mt-2 space-y-1">{(res.gaps || []).map((s, i) => <li key={i} className="flex gap-1.5 text-sm text-ink-700"><XCircle className="mt-0.5 h-4 w-4 shrink-0 text-ink-400" />{s}</li>)}{!res.gaps?.length && <li className="text-sm text-ink-400">—</li>}</ul></div>
          </div>
          {res.advice && <p className="rounded-lg bg-brand-50/60 p-3 text-sm text-ink-700"><Sparkles className="mr-1 inline h-4 w-4 text-brand-600" />{res.advice}</p>}
          {sent || already ? (
            <div className="flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800"><CheckCircle2 className="h-5 w-5" />{t('cv.sent')}</div>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={send} loading={busy}><Send className="h-4 w-4" />{t('cv.sendHR')}</Button>
              <span className="text-xs text-ink-400">{isPro ? t('cv.proPriority') : t('cv.sendHint')}</span>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
