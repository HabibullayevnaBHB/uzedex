import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { useI18n } from '../i18n';
import * as store from '../lib/store';
import { enrichNote, embed, LIMITS } from '../lib/ai';
import { buildClassifier } from '../ml/classifier';
import { TfIdf, cosineSparse, cosineDense, tokenize, normalize } from '../ml/text';
import { RecallModel, features, schedule } from '../ml/recall';
import { DEMO_NOTES } from '../data/demo';

const Ctx = createContext(null);
const DAY = 86400000;

export function DataProvider({ children }) {
  const { user } = useAuth();
  const { lang } = useI18n();
  const uid = user?.uid;
  const [notes, setNotes] = useState([]);
  const [cards, setCards] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const [n, c, r] = await Promise.all([store.list(uid, 'notes'), store.list(uid, 'cards'), store.list(uid, 'reviews')]);
      setNotes(n.sort((a, b) => b.createdAt - a.createdAt));
      setCards(c);
      setReviews(r.sort((a, b) => a.ts - b.ts));
    } finally { setLoading(false); }
  }, [uid]);

  useEffect(() => { if (uid) reload(); else { setNotes([]); setCards([]); setReviews([]); } }, [uid, reload]);

  // ---------- ML models, rebuilt when data changes ----------
  const classifier = useMemo(() => buildClassifier(notes), [notes]);
  const tfidf = useMemo(() => new TfIdf(notes.map((n) => `${n.title} ${n.text}`)), [notes]);
  const noteVecs = useMemo(() => new Map(notes.map((n) => [n.id, tfidf.vector(`${n.title} ${n.title} ${n.tags?.join(' ')} ${n.text}`)])), [notes, tfidf]);
  const recallModel = useMemo(() => RecallModel.train(reviews), [reviews]);

  // ---------- Notes ----------
  const createNote = async ({ text, source = 'text', url, title, enriched }) => {
    const e = enriched || (await enrichNote(text, { lang, classifier }));
    const id = store.newId();
    const emb = await embed(`${e.title}\n${e.cleanText || text}`);
    const note = {
      id, source, url: url || null,
      title: title || e.title, text: e.cleanText || text, rawText: text,
      summary: e.summary, tags: e.tags || [], skills: e.skills || [],
      category: e.category, categoryConfirmed: false, engine: e.engine,
      embedding: emb, lang, createdAt: Date.now()
    };
    await store.put(uid, 'notes', note);
    const newCards = (e.flashcards || []).slice(0, LIMITS.FLASHCARD_MAX).map((f) => ({
      id: store.newId(), noteId: id, q: f.q, a: f.a, reps: 0, ease: 2.5, interval: 0, lapses: 0, due: Date.now(), createdAt: Date.now()
    }));
    if (newCards.length) await store.putMany(uid, 'cards', newCards);
    setNotes((p) => [note, ...p]);
    setCards((p) => [...p, ...newCards]);
    return note;
  };

  const updateNote = async (note) => {
    await store.put(uid, 'notes', note);
    setNotes((p) => p.map((n) => (n.id === note.id ? note : n)));
  };

  const deleteNote = async (id) => {
    await store.remove(uid, 'notes', id);
    const own = cards.filter((c) => c.noteId === id);
    for (const c of own) await store.remove(uid, 'cards', c.id);
    setNotes((p) => p.filter((n) => n.id !== id));
    setCards((p) => p.filter((c) => c.noteId !== id));
  };

  // ---------- Search: keyword vs semantic (embeddings, TF-IDF fallback) ----------
  const search = async (query, { mode = 'semantic', k = LIMITS.MATCH_COUNT_SEARCH, min = LIMITS.MIN_SIMILARITY_SEARCH } = {}) => {
    if (!query.trim()) return [];
    if (mode === 'keyword') {
      const q = normalize(query);
      return notes.filter((n) => normalize(`${n.title} ${n.text} ${n.tags?.join(' ')}`).includes(q)).map((n) => ({ note: n, score: 1, method: 'keyword' }));
    }
    const qEmb = await embed(query, 'RETRIEVAL_QUERY');
    const qVec = tfidf.vector(query);
    const qToks = new Set(tokenize(query));
    // Offline "semantic" signal: the Naive Bayes model maps the query to a topic even when
    // no words overlap (e.g. "pul tejash" → business), and notes of that topic get a boost.
    const [top, second] = classifier.predict(query);
    const confident = top && top.p >= 0.4 && top.p >= 2.5 * (second?.p || 0);
    return notes.map((n) => {
      const lex = cosineSparse(qVec, noteVecs.get(n.id));
      const tagHit = (n.tags || []).some((t) => qToks.has(tokenize(t)[0])) ? 0.15 : 0;
      if (qEmb && n.embedding) {
        const sem = cosineDense(qEmb, n.embedding);
        // Hybrid score: dense semantic similarity + a lexical boost.
        return { note: n, score: 0.8 * sem + 0.2 * lex + tagHit, method: 'embedding' };
      }
      // Offline: TF-IDF is weaker, so the threshold is scaled down.
      const topicBoost = confident && n.category === top.label ? 0.25 + 0.2 * top.p : 0;
      return { note: n, score: Math.min(1, lex * 1.6 + tagHit + topicBoost), method: 'tfidf', scaled: true };
    }).filter((r) => r.score >= (r.method === 'embedding' ? min - 0.1 : min * 0.35)).sort((a, b) => b.score - a.score).slice(0, k);
  };

  const retrieve = (q) => search(q, { k: LIMITS.MATCH_COUNT_CHAT, min: LIMITS.MIN_SIMILARITY_CHAT });

  // ---------- Flashcards ----------
  const reviewCard = async (card, grade) => {
    const now = Date.now();
    const x = features(card, now);
    const y = grade >= 3 ? 1 : 0;
    const predicted = recallModel.predict(card, now);
    const rev = { id: store.newId(), cardId: card.id, x, y, predicted, grade, ts: now };
    const next = schedule(card, grade, now);
    await Promise.all([store.put(uid, 'cards', next), store.put(uid, 'reviews', rev)]);
    setCards((p) => p.map((c) => (c.id === card.id ? next : c)));
    setReviews((p) => [...p, rev]);
  };

  // ---------- Stats ----------
  const stats = useMemo(() => {
    const now = Date.now();
    const days = new Set([...notes.map((n) => new Date(n.createdAt).toDateString()), ...reviews.map((r) => new Date(r.ts).toDateString())]);
    let streak = 0;
    for (let d = 0; d < 365; d++) {
      const key = new Date(now - d * DAY).toDateString();
      if (days.has(key)) streak++; else if (d > 0) break;
    }
    const skillCount = {};
    notes.forEach((n) => (n.skills || []).forEach((s) => { skillCount[s] = (skillCount[s] || 0) + 1; }));
    const due = cards.filter((c) => (c.due || 0) <= now);
    const mastered = cards.filter((c) => (c.interval || 0) >= 7).length;
    const retention = reviews.length ? reviews.filter((r) => r.y).length / reviews.length : null;
    const week = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(now - (6 - i) * DAY).toDateString();
      return { day: new Date(now - (6 - i) * DAY), notes: notes.filter((n) => new Date(n.createdAt).toDateString() === day).length, reviews: reviews.filter((r) => new Date(r.ts).toDateString() === day).length };
    });
    return { streak, skillCount, due, mastered, retention, week };
  }, [notes, cards, reviews]);

  // ---------- Demo / export / wipe ----------
  const loadDemo = async () => {
    const rows = [];
    const newCards = [];
    for (const d of DEMO_NOTES) {
      const id = store.newId();
      const { flashcards, daysAgo, ...rest } = d;
      rows.push({ ...rest, id, rawText: d.text, categoryConfirmed: true, engine: 'demo', embedding: null, lang: 'uz' });
      flashcards.forEach((f, i) => newCards.push({ id: store.newId(), noteId: id, q: f.q, a: f.a, reps: i % 2, ease: 2.5, interval: i % 2 ? 1 : 0, lapses: 0, lastReview: i % 2 ? d.createdAt + DAY : undefined, due: d.createdAt + 2 * DAY, createdAt: d.createdAt }));
    }
    // Compute embeddings when AI is available so semantic search works on demo data too.
    for (const r of rows) r.embedding = await embed(`${r.title}\n${r.text}`);
    await store.putMany(uid, 'notes', rows);
    await store.putMany(uid, 'cards', newCards);
    await reload();
  };

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), user: { email: user.email }, notes: notes.map(({ embedding, ...n }) => n), cards, reviews }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `uzedex-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const wipe = async () => { await store.removeAll(uid, ['notes', 'cards', 'reviews']); await reload(); };

  const value = { notes, cards, reviews, loading, classifier, tfidf, noteVecs, recallModel, stats, createNote, updateNote, deleteNote, search, retrieve, reviewCard, loadDemo, exportData, wipe, reload };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useData = () => useContext(Ctx);
