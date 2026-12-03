// AI layer (Google Gemini). Three modes:
//  - proxy:   VITE_AI_PROXY_URL is set → calls go through our Firebase Function (key stays on server)
//  - direct:  VITE_GEMINI_API_KEY is set → browser calls Gemini directly (fine for a hackathon demo)
//  - offline: no key → local ML fallbacks (extractive summary, NB classifier, TF-IDF RAG) so the demo never breaks
import { extractiveSummary, splitSentences, TfIdf, normalize } from '../ml/text';
import { SKILLS } from '../data/skills';
import { auth } from './firebase';

const KEY = import.meta.env.VITE_GEMINI_API_KEY;
const PROXY = import.meta.env.VITE_AI_PROXY_URL;
// Retired model names (404 on the API) are mapped to their current replacements.
const RETIRED = { 'text-embedding-004': 'gemini-embedding-001', 'embedding-001': 'gemini-embedding-001', 'gemini-1.5-flash': 'gemini-3.5-flash-lite', 'gemini-1.5-pro': 'gemini-3.5-flash-lite', 'gemini-2.0-flash': 'gemini-3.5-flash-lite', 'gemini-2.5-flash': 'gemini-3.5-flash-lite' };
const pickModel = (v, def) => RETIRED[v] || v || def;
const MODEL = pickModel(import.meta.env.VITE_GEMINI_MODEL, 'gemini-3.5-flash-lite');
const EMBED_MODEL = pickModel(import.meta.env.VITE_GEMINI_EMBED_MODEL, 'gemini-embedding-001');
export const EMBED_DIMS = 768;

export const LIMITS = {
  PAGE_TEXT_LIMIT: 6000,
  EMBED_NOTE_LIMIT: 1500,
  MIN_SIMILARITY_CHAT: 0.3,
  MIN_SIMILARITY_SEARCH: 0.45,
  MATCH_COUNT_CHAT: 5,
  MATCH_COUNT_SEARCH: 20,
  MAX_HISTORY_TURNS: 6,
  FLASHCARD_MIN: 3,
  FLASHCARD_MAX: 5,
  RECORD_SECONDS: 60
};

export const aiMode = () => (PROXY ? 'proxy' : KEY && !KEY.startsWith('your_') ? 'direct' : 'offline');
export const aiOnline = () => aiMode() !== 'offline' && navigator.onLine;

const LANG_NAME = { uz: "Uzbek (Latin script)", ru: 'Russian', en: 'English' };

async function call(path, body) {
  const mode = aiMode();
  let res;
  if (mode === 'proxy') {
    const token = auth?.currentUser ? await auth.currentUser.getIdToken() : '';
    res = await fetch(PROXY, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ path, body })
    });
  } else {
    // Key in a header (works for both the classic "AIza…" and the newer key formats, and keeps it out of URLs/logs)
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/${path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(body)
    });
  }
  if (!res.ok) throw new Error(`AI ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function generate({ system, prompt, parts, json = false, temperature = 0.4, history = [] }) {
  const contents = [
    ...history.map((h) => ({ role: h.role === 'user' ? 'user' : 'model', parts: [{ text: h.text }] })),
    { role: 'user', parts: parts || [{ text: prompt }] }
  ];
  const data = await call(`models/${MODEL}:generateContent`, {
    contents,
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    generationConfig: { temperature, ...(json ? { responseMimeType: 'application/json' } : {}) }
  });
  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
  if (!json) return text.trim();
  try { return JSON.parse(text.replace(/^```json|```$/g, '').trim()); } catch { throw new Error('AI returned invalid JSON'); }
}

// ---------------- Embeddings ----------------
export async function embed(text, taskType = 'RETRIEVAL_DOCUMENT') {
  if (!aiOnline()) return null;
  try {
    const data = await call(`models/${EMBED_MODEL}:embedContent`, {
      model: `models/${EMBED_MODEL}`,
      content: { parts: [{ text: String(text).slice(0, LIMITS.EMBED_NOTE_LIMIT) }] },
      taskType,
      outputDimensionality: EMBED_DIMS
    });
    return data?.embedding?.values || null;
  } catch (e) {
    console.warn('embed failed', e);
    return null;
  }
}

// ---------------- Speech-to-text ----------------
export async function transcribeAudio(blob, lang) {
  if (!aiOnline()) return null;
  const b64 = await new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
  return generate({
    parts: [
      { inline_data: { mime_type: (blob.type || 'audio/webm').split(';')[0], data: b64 } },
      { text: `Transcribe this lecture fragment verbatim. The speech may be in Uzbek, Russian or English (UI language hint: ${LANG_NAME[lang]}). Keep the original language, use Latin script for Uzbek, add punctuation. Return only the transcript text.` }
    ],
    temperature: 0
  });
}

// ---------------- Enrichment (title, summary, tags, skills, flashcards) ----------------
export function extractSkillsOffline(text) {
  const t = ` ${normalize(text)} `;
  return Object.entries(SKILLS).filter(([, al]) => al.some((a) => t.includes(a))).map(([s]) => s);
}

function offlineEnrich(text, classifier, lang) {
  const clean = text.replace(/\s+/g, ' ').replace(/\b(eee+|mmm+|ну|э+|uh+|um+)\b[,]?\s*/gi, '').trim();
  const sents = splitSentences(clean);
  const tf = new TfIdf(sents.length ? sents : [clean]);
  const top = tf.topTerms(clean, 4);
  const first = (sents[0] || clean).split(' ').slice(0, 7).join(' ').replace(/[.,;:!?]$/, '');
  const pred = classifier ? classifier.predict(clean)[0] : { label: 'dev', p: 0 };
  // Cloze-style flashcards: hide a key term in a key sentence.
  const flash = [];
  for (const s of sents) {
    if (flash.length >= LIMITS.FLASHCARD_MAX) break;
    const words = s.split(' ').filter((w) => w.replace(/[^\p{L}]/gu, '').length > 5);
    if (s.length < 30 || !words.length) continue;
    const target = words.sort((a, b) => b.length - a.length)[0].replace(/[.,;:!?()"]/g, '');
    flash.push({ q: s.replace(target, '_____'), a: target });
  }
  const label = { uz: 'Bo\'sh joyni to\'ldiring', ru: 'Заполните пропуск', en: 'Fill in the blank' }[lang];
  return {
    title: first.charAt(0).toUpperCase() + first.slice(1),
    summary: extractiveSummary(clean, 2),
    tags: top.map((stemmed) => {
      // map the stem back to the first full word in the text that starts with it
      const word = clean.split(/[^\p{L}\p{N}+#'.-]+/u).find((w) => normalize(w).startsWith(stemmed)) || stemmed;
      return word.replace(/[^\p{L}\p{N}+#]/gu, '');
    }).filter((w) => w.length > 1).map((t) => t[0].toUpperCase() + t.slice(1)).slice(0, 4),
    skills: extractSkillsOffline(clean),
    category: pred.label,
    categoryConfidence: pred.p,
    cleanText: clean,
    flashcards: flash.slice(0, LIMITS.FLASHCARD_MAX).map((f) => ({ ...f, q: `${label}: ${f.q}` })),
    engine: 'offline'
  };
}

export async function enrichNote(text, { lang, classifier }) {
  const base = offlineEnrich(text, classifier, lang);
  if (!aiOnline()) return base;
  try {
    const out = await generate({
      json: true,
      system: `You are an academic note assistant for university students in Uzbekistan. Respond ONLY with JSON.`,
      prompt: `Process this raw lecture/study note. Remove filler words and fix punctuation, keep the original language of the note.
Return JSON with keys:
 "title": short title (max 8 words) in ${LANG_NAME[lang]},
 "summary": exactly 2 sentences in ${LANG_NAME[lang]},
 "tags": 2-4 topic tags (single words, no #),
 "skills": professional skills from this list that the note evidences: ${Object.keys(SKILLS).join(', ')},
 "category": one of dev, data, design, business, science, languages,
 "cleanText": the cleaned note text,
 "flashcards": ${LIMITS.FLASHCARD_MIN}-${LIMITS.FLASHCARD_MAX} objects {"q": question, "a": short answer} in ${LANG_NAME[lang]} testing the key ideas.
NOTE:
"""${text.slice(0, LIMITS.PAGE_TEXT_LIMIT)}"""`
    });
    return {
      ...base,
      ...out,
      skills: [...new Set([...(out.skills || []), ...base.skills])].filter((s) => SKILLS[s]),
      category: out.category || base.category,
      engine: 'gemini'
    };
  } catch (e) {
    console.warn('enrich fallback', e);
    return base;
  }
}

// ---------------- RAG chat ----------------
export async function ragAnswer(question, sources, history, lang) {
  if (!sources.length) {
    if (aiOnline()) {
      // No relevant notes (or none yet): answer as a general study assistant instead of refusing.
      return generate({
        system: `You are Uzedex, a friendly AI study and career assistant for university students in Uzbekistan. The student's saved notes contain nothing relevant to this message, so answer from general knowledge. For greetings or questions about yourself, briefly introduce Uzedex (lecture notes with AI, flashcards, mentors, internships, CV analysis). For study questions, give a clear, correct answer and at the end add one short line saying this answer is general and not from their notes, suggesting they save a note on the topic. Reply in ${LANG_NAME[lang]}. Be concise, use short lists when helpful.`,
        history: history.slice(-LIMITS.MAX_HISTORY_TURNS * 2),
        prompt: question,
        temperature: 0.5
      });
    }
    return { uz: "Saqlangan qaydlaringiz ichida bu savolga mos ma'lumot topilmadi. Avval shu mavzuda qayd qo'shing (AI kaliti ulansa, umumiy savollarga ham javob beraman).", ru: 'В ваших заметках нет подходящей информации. Добавьте заметку по этой теме (с подключённым AI-ключом я отвечаю и на общие вопросы).', en: "I couldn't find anything relevant in your saved notes. Add a note on this topic (with an AI key connected I also answer general questions)." }[lang];
  }
  if (!aiOnline()) {
    // Offline RAG: pick the sentences from the retrieved notes most similar to the question.
    const sents = sources.flatMap((s, i) => splitSentences(s.text).map((x) => ({ x, i })));
    const tf = new TfIdf([question, ...sents.map((s) => s.x)]);
    const qv = tf.vector(question);
    let ranked = sents.map((s) => {
      const v = tf.vector(s.x); let sc = 0; for (const [t, w] of qv) sc += w * (v.get(t) || 0); return { ...s, sc };
    }).sort((a, b) => b.sc - a.sc);
    const best = ranked[0]?.sc || 0;
    ranked = ranked.filter((r) => r.sc >= best * 0.5).slice(0, 3);
    const intro = { uz: 'Qaydlaringizga ko\'ra (oflayn rejim):', ru: 'Согласно вашим заметкам (офлайн-режим):', en: 'According to your notes (offline mode):' }[lang];
    return `${intro}\n\n${ranked.map((r) => `• ${r.x} [${r.i + 1}]`).join('\n')}`;
  }
  const ctx = sources.map((s, i) => `[${i + 1}] (${new Date(s.createdAt).toLocaleDateString()}) ${s.title}\n${s.text.slice(0, 1500)}`).join('\n\n');
  return generate({
    system: `You are Uzedex, a study assistant. Base your answer on the student's notes given as numbered sources and cite them inline like [1], [2]. If the notes only partly cover the question, complete the answer from general knowledge and clearly mark which part is not from their notes. Never invent citations. Reply in ${LANG_NAME[lang]}. Be concise and clear, use short lists when helpful.`,
    history: history.slice(-LIMITS.MAX_HISTORY_TURNS * 2),
    prompt: `SOURCES:\n${ctx}\n\nQUESTION: ${question}`,
    temperature: 0.3
  });
}

// ---------------- Career ----------------
export async function interviewPrep(vacancy, notes, missing, lang) {
  if (!aiOnline()) {
    const q = {
      uz: (s) => `${s} bo'yicha o'z tajribangiz va loyihangiz haqida gapirib bering.`,
      ru: (s) => `Расскажите о своём опыте и проекте, связанном с ${s}.`,
      en: (s) => `Tell us about your experience or a project involving ${s}.`
    }[lang];
    return {
      questions: vacancy.skills.slice(0, 5).map((s) => ({ q: q(s), hint: notes.find((n) => (n.skills || []).includes(s))?.summary || '' })),
      plan: missing.map((s) => ({ skill: s, step: { uz: `${s}: 2 hafta, kuniga 1 soat — asoslar + kichik loyiha`, ru: `${s}: 2 недели по 1 часу в день — основы + мини-проект`, en: `${s}: 2 weeks, 1 hour/day — basics + a mini project` }[lang] }))
    };
  }
  const ctx = notes.slice(0, 8).map((n) => `- ${n.title}: ${n.summary}`).join('\n');
  return generate({
    json: true,
    system: 'You are a career coach for students in Uzbekistan. Respond ONLY with JSON.',
    prompt: `Vacancy: ${vacancy.title} at ${vacancy.company}. Required skills: ${vacancy.skills.join(', ')}.
Student's study notes:\n${ctx}\nMissing skills: ${missing.join(', ') || 'none'}.
Return JSON {"questions":[{"q":"interview question","hint":"how to answer using the student's notes"}] (5 items), "plan":[{"skill":"...","step":"concrete 2-week learning step"}] (one per missing skill)}. Language: ${LANG_NAME[lang]}.`
  });
}

// ---------------- Link import ----------------
// Uses the public r.jina.ai reader (CORS-enabled) to get readable text of a web page.
export async function fetchPageText(url) {
  const res = await fetch(`https://r.jina.ai/${url}`, { headers: { Accept: 'text/plain' } });
  if (!res.ok) throw new Error('fetch failed');
  const txt = await res.text();
  const titleMatch = txt.match(/^Title:\s*(.+)$/m);
  const body = txt.split(/Markdown Content:\s*/)[1] || txt;
  return { title: titleMatch?.[1]?.trim() || url, text: body.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').slice(0, LIMITS.PAGE_TEXT_LIMIT) };
}

// ---------------- CV analysis (AI + offline ML fallback) ----------------
export function offlineCvScore(cvText, profileSkills, target) {
  const req = target.skills || [];
  const have = new Set([...(profileSkills || []), ...extractSkillsOffline(cvText)]);
  const skillPart = req.length ? req.filter((s) => have.has(s)).length / req.length : 0;
  const tf = new TfIdf([cvText, `${target.title} ${req.join(' ')}`]);
  const a = tf.vector(cvText), b = tf.vector(`${target.title} ${req.join(' ')}`);
  let sim = 0; for (const [t, w] of b) sim += w * (a.get(t) || 0);
  const completeness = Math.min(1, cvText.length / 1200);
  return Math.round(100 * (0.65 * skillPart + 0.2 * Math.min(1, sim * 2) + 0.15 * completeness));
}

export async function analyzeCV(cvText, profileSkills, target, lang) {
  const base = offlineCvScore(cvText, profileSkills, target);
  const have = new Set([...(profileSkills || []), ...extractSkillsOffline(cvText)]);
  const fallback = {
    score: base,
    strengths: (target.skills || []).filter((s) => have.has(s)),
    gaps: (target.skills || []).filter((s) => !have.has(s)),
    advice: {
      uz: "CV'ga loyihalar va ularning natijalarini raqamlar bilan qo'shing, yetishmayotgan ko'nikmalar bo'yicha qisqa kurs yoki ustoz darsini o'ting.",
      ru: 'Добавьте в CV проекты с измеримыми результатами и закройте недостающие навыки коротким курсом или уроком с ментором.',
      en: 'Add projects with measurable results to your CV and close missing skills with a short course or mentor lesson.'
    }[lang],
    engine: 'offline'
  };
  if (!aiOnline()) return fallback;
  try {
    const out = await generate({
      json: true,
      system: 'You are an HR screening assistant for junior roles in Uzbekistan. Be fair and specific. Respond ONLY with JSON.',
      prompt: `Evaluate how well this candidate fits the role.
ROLE: ${target.title} (${target.org || ''}). Required skills: ${(target.skills || []).join(', ')}.
VERIFIED SKILLS FROM STUDY ACTIVITY: ${(profileSkills || []).join(', ') || 'none'}.
CV:
"""${cvText.slice(0, 5000)}"""
Return JSON {"score": 0-100 integer, "strengths": [short strings], "gaps": [short strings], "advice": "2-3 sentences", "summaryForHR": "2 sentences about the candidate"} in ${LANG_NAME[lang]}.`
    });
    return { ...fallback, ...out, score: Math.max(0, Math.min(100, Math.round(out.score ?? base))), engine: 'gemini' };
  } catch (e) { console.warn(e); return fallback; }
}
