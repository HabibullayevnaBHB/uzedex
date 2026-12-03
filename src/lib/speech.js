// Browser speech helpers: wake-word listener (Web Speech API), beep, and support detection.
const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const speechSupported = Boolean(SR);
export const recorderSupported = typeof window !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export const WAKE_WORDS = ['yozib ol', 'yozibol', 'yozib oling', 'yozvol', 'запиши', 'записывай', 'record', 'start recording', 'take note'];
export const STOP_WORDS = ["to'xtat", 'toxtat', 'тўхтат', 'стоп', 'остановить', 'stop recording'];

const norm = (s) => s.toLowerCase().replace(/[‘’ʻʼ`]/g, "'");

export function createRecognizer({ lang, continuous = true, interim = true, onText, onFinal, onEnd, onError }) {
  if (!SR) return null;
  const r = new SR();
  r.lang = lang;
  r.continuous = continuous;
  r.interimResults = interim;
  r.maxAlternatives = 1;
  r.onresult = (e) => {
    let interimTxt = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const txt = e.results[i][0].transcript;
      if (e.results[i].isFinal) onFinal?.(txt); else interimTxt += txt;
    }
    onText?.(interimTxt);
  };
  r.onend = () => onEnd?.();
  r.onerror = (e) => onError?.(e.error);
  return r;
}

export const containsAny = (text, words) => { const t = norm(text); return words.some((w) => t.includes(w)); };

export function beep(freq = 880, ms = 160) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = freq; o.type = 'sine';
    g.gain.setValueAtTime(0.18, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000);
    o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + ms / 1000);
    setTimeout(() => ctx.close(), ms + 100);
  } catch { /* ignore */ }
}
