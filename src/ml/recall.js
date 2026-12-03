// Memory model for flashcards.
// 1) SM-2 spaced-repetition schedules the next review.
// 2) A logistic-regression model (trained online with SGD on the user's own review log)
//    predicts P(recall) for every card right now → "forgetting risk", used to prioritise reviews.

const sigmoid = (z) => 1 / (1 + Math.exp(-z));
const DAY = 86400000;

export function features(card, now = Date.now()) {
  const days = card.lastReview ? (now - card.lastReview) / DAY : 0;
  const interval = Math.max(card.interval || 0.5, 0.5);
  return [
    1,                                    // bias
    Math.log1p(card.reps || 0),           // practice
    -Math.log1p(card.lapses || 0),        // past failures
    -days / interval,                     // elapsed relative to scheduled interval (forgetting curve)
    (card.ease || 2.5) - 2.5,             // card easiness
    card.lastGrade != null ? card.lastGrade / 5 : 0.5
  ];
}

// Prior weights chosen to mimic an exponential forgetting curve before any data exists.
export const PRIOR_WEIGHTS = [1.2, 0.6, 0.5, 1.6, 0.8, 0.6];

export class RecallModel {
  constructor(weights = PRIOR_WEIGHTS) { this.w = [...weights]; this.lr = 0.08; this.seen = 0; this.loss = []; }
  predict(card, now) { const x = features(card, now); return sigmoid(x.reduce((s, xi, i) => s + xi * this.w[i], 0)); }
  // One SGD step on log-loss; x = features at review time, y = recalled (1) or not (0).
  update(x, y) {
    const p = sigmoid(x.reduce((s, xi, i) => s + xi * this.w[i], 0));
    const g = p - y;
    this.w = this.w.map((wi, i) => wi - this.lr * (g * x[i] + 0.001 * wi));
    this.seen++;
    this.loss.push(-(y * Math.log(p + 1e-9) + (1 - y) * Math.log(1 - p + 1e-9)));
    return p;
  }
  static train(reviewLog) {
    const m = new RecallModel();
    for (const r of reviewLog) m.update(r.x, r.y);
    return m;
  }
}

// SM-2. grade: 0..5 (we use 1 = again, 3 = hard, 4 = good, 5 = easy)
export function schedule(card, grade, now = Date.now()) {
  const c = { ...card };
  c.reps = (c.reps || 0);
  c.ease = c.ease || 2.5;
  if (grade < 3) {
    c.lapses = (c.lapses || 0) + 1;
    c.reps = 0;
    c.interval = 0.007; // ~10 minutes
  } else {
    c.reps += 1;
    c.interval = c.reps === 1 ? 1 : c.reps === 2 ? 3 : Math.round((c.interval || 1) * c.ease);
    if (grade === 5) c.interval = Math.round(c.interval * 1.3 * 10) / 10;
  }
  c.ease = Math.max(1.3, c.ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  c.lastGrade = grade;
  c.lastReview = now;
  c.due = now + c.interval * DAY;
  return c;
}
