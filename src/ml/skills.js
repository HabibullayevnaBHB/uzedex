// Skill profile + vacancy matching (Uzcareer bridge).
// Strength of a skill grows with the number of notes evidencing it and with how well the
// student actually remembers those notes (mastered flashcards) — saving is not the same as learning.
import { VACANCIES } from '../data/vacancies';

export function skillProfile(notes, cards) {
  const byNote = {};
  cards.forEach((c) => { (byNote[c.noteId] ||= []).push(c); });
  const raw = {};
  for (const n of notes) {
    const nc = byNote[n.id] || [];
    const mastery = nc.length ? nc.filter((c) => (c.interval || 0) >= 3).length / nc.length : 0;
    for (const s of n.skills || []) raw[s] = (raw[s] || 0) + 0.55 + 0.6 * mastery;
  }
  const out = {};
  for (const [s, v] of Object.entries(raw)) out[s] = 1 - Math.exp(-v);
  return out;
}

export function matchVacancies(profile, vacancies = VACANCIES) {
  return vacancies.map((v) => {
    const parts = v.skills.map((s) => profile[s] || 0);
    const score = parts.reduce((a, b) => a + b, 0) / v.skills.length;
    return {
      vacancy: v,
      score,
      matched: v.skills.filter((s) => (profile[s] || 0) >= 0.3),
      missing: v.skills.filter((s) => (profile[s] || 0) < 0.3)
    };
  }).sort((a, b) => b.score - a.score);
}
