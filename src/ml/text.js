// Text utilities shared by the in-browser ML models (tokenizer, stop-words, TF-IDF, cosine).

const STOP = new Set(`
a an the and or but if of to in on at for with by from as is are was were be been being it its this that these those
i you he she we they me my your our their what which who whom how why when where not no yes do does did done can could
will would should may might must have has had just about into than then there here also very more most so such only
va yoki ham bu shu u ular biz siz men sen bilan uchun lekin ammo agar emas edi bo'ladi bo'lib bo'lgan kerak mumkin
nima qanday qachon qayerda nega har bir hamma juda eng yana esa deb degan qilib qiladi qilish orqali haqida kabi
uning ularning bizning sizning mening o'z endi hali faqat ya'ni balki chunki ekan dir mi chi da dan ga ni ning
и в во не что он на я с со как а то все она так его но да ты к у же вы за бы по только ее мне было вот от меня еще нет
о из ему теперь когда даже ну вдруг ли если уже или ни быть был него до вас нибудь опять уж вам ведь там потом себя
ничего ей может они тут где есть надо ней для мы тебя их чем была сам чтоб без будто чего раз тоже себе под будет ж
тогда кто этот того потому этого какой совсем ним здесь этом один почти мой тем чтобы нее сейчас были куда зачем всех
это эти эта при также который которые которая сегодня вчера bugun kecha today yesterday
`.split(/\s+/).filter(Boolean));

export function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/ё/g, 'е');
}

// Light stemming: trims the most common Uzbek / Russian / English suffixes so that
// "darslar", "darsda", "darsni" -> "dars". Crude but language-agnostic and fast.
const SUFFIXES = [
  'larning', 'lardan', 'larda', 'larga', 'larni', 'lari', 'lar', 'ning', 'dagi', 'idan', 'dan', 'da', 'ga', 'ni', 'ing',
  'ами', 'ями', 'ого', 'его', 'ому', 'ему', 'ыми', 'ими', 'ах', 'ях', 'ов', 'ев', 'ей', 'ой', 'ая', 'яя', 'ые', 'ие', 'ый', 'ий', 'ом', 'ем', 'ам', 'ям', 'а', 'я', 'ы', 'и', 'у', 'ю', 'е', 'о',
  'ing', 'ed', 'es', 's'
];
export function stem(w) {
  if (w.length <= 4) return w;
  for (const suf of SUFFIXES) {
    if (w.endsWith(suf) && w.length - suf.length >= 3) return w.slice(0, -suf.length);
  }
  return w;
}

export function tokenize(s) {
  return (normalize(s).match(/[a-zЀ-ӿ0-9'+#.]+/g) || [])
    .map((w) => w.replace(/^[.']+|[.']+$/g, ''))
    .filter((w) => w.length > 1 && !STOP.has(w))
    .map(stem);
}

export function splitSentences(s) {
  return String(s || '').replace(/\s+/g, ' ').split(/(?<=[.!?…])\s+/).map((x) => x.trim()).filter((x) => x.length > 3);
}

// ---------- TF-IDF ----------
export class TfIdf {
  constructor(docs = []) { this.fit(docs); }
  fit(docs) {
    this.N = docs.length;
    this.df = new Map();
    for (const d of docs) for (const t of new Set(tokenize(d))) this.df.set(t, (this.df.get(t) || 0) + 1);
    return this;
  }
  idf(t) { return Math.log((1 + this.N) / (1 + (this.df.get(t) || 0))) + 1; }
  // Sparse, L2-normalised vector as Map(term -> weight).
  vector(text) {
    const tf = new Map();
    const toks = tokenize(text);
    for (const t of toks) tf.set(t, (tf.get(t) || 0) + 1);
    const v = new Map();
    let norm = 0;
    for (const [t, c] of tf) { const w = (1 + Math.log(c)) * this.idf(t); v.set(t, w); norm += w * w; }
    norm = Math.sqrt(norm) || 1;
    for (const [t, w] of v) v.set(t, w / norm);
    return v;
  }
  topTerms(text, k = 5) {
    return [...this.vector(text).entries()].sort((a, b) => b[1] - a[1]).slice(0, k).map(([t]) => t);
  }
}

export function cosineSparse(a, b) {
  let s = 0;
  const [small, big] = a.size < b.size ? [a, b] : [b, a];
  for (const [t, w] of small) { const o = big.get(t); if (o) s += w * o; }
  return s;
}

export function cosineDense(a, b) {
  if (!a || !b || a.length !== b.length) return 0;
  let s = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { s += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return s / (Math.sqrt(na * nb) || 1);
}

// Extractive summary: ranks sentences by centrality (avg TF-IDF similarity to the rest).
export function extractiveSummary(text, n = 2) {
  const sents = splitSentences(text);
  if (sents.length <= n) return sents.join(' ');
  const tf = new TfIdf(sents);
  const vecs = sents.map((s) => tf.vector(s));
  const scores = vecs.map((v, i) => vecs.reduce((acc, w, j) => (i === j ? acc : acc + cosineSparse(v, w)), 0) + (i === 0 ? 0.15 : 0));
  return scores.map((s, i) => [s, i]).sort((a, b) => b[0] - a[0]).slice(0, n).sort((a, b) => a[1] - b[1]).map(([, i]) => sents[i]).join(' ');
}
