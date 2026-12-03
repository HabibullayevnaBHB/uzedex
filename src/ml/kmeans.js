// K-means over dense vectors (Gemini embeddings) or TF-IDF projected to a shared vocabulary.
// Used to discover topic clusters for the knowledge graph.
import { cosineDense } from './text';

export function kmeans(vectors, k, iters = 25, seed = 42) {
  const n = vectors.length;
  if (!n) return { labels: [], centroids: [] };
  k = Math.max(1, Math.min(k, n));
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  // k-means++ init
  const centroids = [vectors[Math.floor(rand() * n)].slice()];
  while (centroids.length < k) {
    const d = vectors.map((v) => Math.min(...centroids.map((c) => 1 - cosineDense(v, c))));
    const sum = d.reduce((a, b) => a + b, 0) || 1;
    let r = rand() * sum, i = 0;
    while (i < n - 1 && (r -= d[i]) > 0) i++;
    centroids.push(vectors[i].slice());
  }
  let labels = new Array(n).fill(0);
  for (let it = 0; it < iters; it++) {
    const next = vectors.map((v) => {
      let best = 0, bs = -Infinity;
      centroids.forEach((c, j) => { const sim = cosineDense(v, c); if (sim > bs) { bs = sim; best = j; } });
      return best;
    });
    const changed = next.some((l, i) => l !== labels[i]);
    labels = next;
    for (let j = 0; j < k; j++) {
      const members = vectors.filter((_, i) => labels[i] === j);
      if (!members.length) continue;
      centroids[j] = members[0].map((_, d) => members.reduce((a, m) => a + m[d], 0) / members.length);
    }
    if (!changed && it > 0) break;
  }
  return { labels, centroids };
}

// Turns sparse TF-IDF maps into dense vectors over the union vocabulary (top terms only).
export function densify(sparseVecs, maxDims = 300) {
  const weight = new Map();
  for (const v of sparseVecs) for (const [t, w] of v) weight.set(t, (weight.get(t) || 0) + w);
  const vocab = [...weight.entries()].sort((a, b) => b[1] - a[1]).slice(0, maxDims).map(([t]) => t);
  return { vocab, vectors: sparseVecs.map((v) => vocab.map((t) => v.get(t) || 0)) };
}
