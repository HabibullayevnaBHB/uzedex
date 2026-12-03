// Deterministic demo data for the admin panel (users, staff, orgs, contracts, 12 months of
// transactions, payouts). Lets the panel show real-looking analytics on a fresh install.
import * as store from '../lib/store';
import { COLS, hashPassword } from './platform';
import { ORGS, EVENTS, LESSONS } from '../data/marketplace';

const FIRST = ['Aziz', 'Dilnoza', 'Jasur', 'Madina', 'Sardor', 'Nilufar', 'Bekzod', 'Gulnoza', 'Otabek', 'Shahzoda', 'Rustam', 'Kamola', 'Javlon', 'Sevara', 'Farrux', 'Zarina', 'Islom', 'Malika', 'Doston', 'Lola'];
const LAST = ['Karimov', 'Tursunova', 'Aliyev', 'Rasulova', 'Yusupov', 'Ergasheva', 'Rahimov', 'Nazarova', 'Toshmatov', 'Sobirova', 'Qodirov', 'Mirzayeva'];
const DAY = 86400000;

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export async function seedPlatform({ force = false } = {}) {
  const existing = await store.listShared(COLS.users);
  if (existing.some((u) => u.seed) && !force) return false;
  const r = rng(20261202);
  const now = Date.now();
  const pick = (a) => a[Math.floor(r() * a.length)];
  const demoPw = await hashPassword('Demo@2026');

  // users: growth curve over 12 months
  const users = [];
  for (let i = 0; i < 86; i++) {
    const ageDays = i < 7 ? i : Math.floor(Math.pow(r(), 0.7) * 360); // a few sign-ups this week
    const f = pick(FIRST), l = pick(LAST);
    const plan = r() < 0.18 ? (r() < 0.4 ? 'pro_year' : 'pro_month') : 'free';
    users.push({ id: `seed-u${i}`, seed: true, name: `${f} ${l}`, email: `${f.toLowerCase()}.${l.toLowerCase()}${i}@example.uz`, role: 'student', status: r() < 0.04 ? 'blocked' : 'active', plan, createdAt: now - ageDays * DAY, lastActive: now - Math.floor(r() < 0.68 ? r() * Math.min(ageDays, 29) : Math.min(ageDays, 30 + r() * 150)) * DAY, provider: r() < 0.55 ? 'google.com' : 'password', passwordHash: demoPw });
  }
  const staff = [
    { id: 'seed-s1', name: 'Nodir Admin', email: 'nodir.admin@uzedex.uz', role: 'admin' },
    { id: 'seed-s2', name: 'Feruza Moderator', email: 'moderator@uzedex.uz', role: 'moderator' },
    { id: 'seed-s3', name: 'Akmal Finance', email: 'finance@uzedex.uz', role: 'finance' },
    { id: 'seed-s4', name: 'Shoira HR', email: 'hr@silkcode.uz', role: 'hr', orgId: 'o1' },
    { id: 'seed-s5', name: 'Bobur HR', email: 'hr@amuai.uz', role: 'hr', orgId: 'o3' },
    { id: 'seed-s6', name: 'Dilshod Rahimov', email: 'dilshod@mentor.uz', role: 'mentor' }
  ].map((s) => ({ ...s, seed: true, status: 'active', plan: 'free', createdAt: now - 200 * DAY, lastActive: now - DAY, provider: 'password', passwordHash: demoPw }));

  const orgDetails = ORGS.map((o, i) => ({ ...o, seed: true, inn: String(300000000 + i * 12345), contact: pick(FIRST) + ' ' + pick(LAST), email: `hr@${o.name.toLowerCase().replace(/\s+/g, '')}.uz`, phone: `+998 90 ${100 + i * 7}-${10 + i}-${20 + i}`, verified: i !== 5, status: 'active', createdAt: now - (300 - i * 30) * DAY }));

  const TIER = { basic: 0.1, standard: 0.15, premium: 0.2 };
  const contracts = orgDetails.flatMap((o, i) => {
    const out = [];
    const n = o.tier === 'premium' ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const start = now - (240 - i * 25 - k * 90) * DAY;
      const hires = 2 + Math.floor(r() * 6);
      const salary = (5 + Math.floor(r() * 8)) * 1000000;
      out.push({ id: `seed-c${i}${k}`, seed: true, orgId: o.id, number: `UZX-2026-${String(i * 10 + k + 1).padStart(3, '0')}`, tier: o.tier, rate: TIER[o.tier], hires, salary, value: hires * salary, commission: Math.round(hires * salary * TIER[o.tier]), start, end: start + 365 * DAY, status: k === 1 && i === 0 ? 'pending' : 'active', createdAt: start });
    }
    return out;
  });

  // transactions over 12 months (pro subs, event tickets 10%, lesson fees 15%, contract commissions)
  const tx = [];
  for (let m = 11; m >= 0; m--) {
    const monthStart = new Date(new Date(now).getFullYear(), new Date(now).getMonth() - m, 1).getTime();
    const growth = 1 + (11 - m) * 0.22;
    const t = (days) => Math.min(now - 3600000, monthStart + days * DAY);
    for (let k = 0; k < Math.round(6 * growth); k++) { const yr = r() < 0.3; const g = yr ? 290000 : 29000; tx.push({ kind: 'pro', title: yr ? 'Uzedex Pro (yearly)' : 'Uzedex Pro (monthly)', gross: g, fee: g, net: 0, ts: t(r() * 28) }); }
    for (let k = 0; k < Math.round(9 * growth); k++) { const e = pick(EVENTS); if (!e.price) continue; tx.push({ kind: 'event', itemId: e.id, orgId: e.orgId, title: e.title.uz, gross: e.price, fee: Math.round(e.price * 0.1), net: Math.round(e.price * 0.9), ts: t(r() * 28) }); }
    for (let k = 0; k < Math.round(7 * growth); k++) { const l = pick(LESSONS.filter((x) => x.price)); tx.push({ kind: 'lesson', itemId: l.id, mentorId: l.mentorId, title: l.title.uz, gross: l.price, fee: Math.round(l.price * 0.15), net: Math.round(l.price * 0.85), ts: t(r() * 28) }); }
    if (m % 2 === 0 || r() < 0.4) { const c = pick(contracts); const g = Math.round(c.salary * (1 + Math.floor(r() * 2))); tx.push({ kind: 'contract', orgId: c.orgId, contractId: c.id, title: `Hiring commission ${c.number}`, gross: g, fee: Math.round(g * c.rate), net: 0, ts: t(r() * 28) }); }
  }
  const users2 = [...users, ...staff];
  const transactions = tx.filter((x) => x.ts < now).map((x, i) => ({ ...x, id: `seed-t${i}`, seed: true, status: r() < 0.02 ? 'refunded' : 'paid', method: pick(['Payme', 'Click', 'Uzcard / Humo']), userId: pick(users).id }));

  // payouts for organisers / mentors (net amounts), older ones paid
  const payeeTotals = {};
  transactions.filter((x) => x.net > 0 && x.status === 'paid').forEach((x) => {
    const payee = x.orgId ? `org:${x.orgId}` : `mentor:${x.mentorId}`;
    const month = new Date(x.ts).toISOString().slice(0, 7);
    const key = `${payee}|${month}`;
    payeeTotals[key] = (payeeTotals[key] || 0) + x.net;
  });
  const thisMonth = new Date(now).toISOString().slice(0, 7);
  const payouts = Object.entries(payeeTotals).map(([k, amount], i) => {
    const [payee, month] = k.split('|');
    return { id: `seed-p${i}`, seed: true, payee, month, amount, status: month === thisMonth ? 'pending' : 'paid', paidAt: month === thisMonth ? null : new Date(`${month}-28`).getTime() };
  });

  const audit = [
    { id: 'seed-a1', ts: now - 3 * DAY, actor: 'nodir.admin@uzedex.uz', actorRole: 'admin', action: 'org.verify', target: 'Amu AI', details: '' },
    { id: 'seed-a2', ts: now - 2 * DAY, actor: 'finance@uzedex.uz', actorRole: 'finance', action: 'payout.paid', target: 'org:o1', details: '' },
    { id: 'seed-a3', ts: now - DAY, actor: 'moderator@uzedex.uz', actorRole: 'moderator', action: 'user.block', target: 'spam.account@example.uz', details: 'Spam in team chat' }
  ].map((a) => ({ ...a, seed: true }));

  await store.putManyShared(COLS.users, users2);
  await store.putManyShared(COLS.orgs, orgDetails);
  await store.putManyShared(COLS.contracts, contracts);
  await store.putManyShared(COLS.transactions, transactions);
  await store.putManyShared(COLS.payouts, payouts);
  await store.putManyShared(COLS.audit, audit);
  await store.putManyShared(COLS.reports, [{ id: 'seed-r1', seed: true, ts: now - 5 * 3600000, teamId: 't1', messageId: null, text: 'Kursni arzon sotaman, lichkaga yozing!!!', author: 'spam.account', reporter: 'Aziza N.', reason: 'spam', status: 'open' }]);
  return true;
}
