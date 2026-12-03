// Platform service layer: one place for every shared (admin-managed) entity.
// UI components never talk to Firestore/localStorage directly for these — they call this module.
import * as store from '../lib/store';
import { isFirebaseConfigured, app } from '../lib/firebase';
import { DEFAULT_ROLES } from './permissions';

export const COLS = {
  users: 'users', roles: 'roles', orgs: 'orgs', contracts: 'contracts', transactions: 'transactions',
  payouts: 'payouts', audit: 'audit', settings: 'settings', announcements: 'announcements', reports: 'reports',
  mentors: 'mentors', lessons: 'lessons', internships: 'internships', events: 'events', teams: 'teams', applications: 'applications'
};

export const list = (col) => store.listShared(col);
export const save = (col, row) => store.putShared(col, { ...row, id: row.id || store.newId(), updatedAt: Date.now() });
export const remove = (col, id) => store.removeShared(col, id);
export const newId = store.newId;

// ---------- password hashing (demo-mode accounts only; Firebase Auth handles real passwords) ----------
export async function hashPassword(pw) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`uzedex:${pw}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// ---------- users registry ----------
export async function upsertUserRecord(user) {
  // Firebase: read only the caller's own doc (rules forbid listing users). Demo: match by id or email.
  const existing = (await store.getShared(COLS.users, user.uid)) || (isFirebaseConfigured ? null : (await list(COLS.users)).find((u) => u.email && u.email === user.email));
  const row = existing
    ? { ...existing, lastActive: Date.now(), name: existing.name || user.displayName }
    : { id: user.uid, email: user.email, name: user.displayName || user.email, role: 'student', status: 'active', plan: 'free', createdAt: Date.now(), lastActive: Date.now(), provider: user.provider };
  await store.putShared(COLS.users, row);
  return row;
}

// keep the registry's plan in sync with the user's own subscription (admin analytics, MRR)
export async function setUserPlan(uid, plan) {
  const rec = await store.getShared(COLS.users, uid);
  if (rec) await store.putShared(COLS.users, { ...rec, plan, planSince: Date.now() });
}

export async function findUserByEmail(email) {
  const all = await list(COLS.users);
  return all.find((u) => u.email?.toLowerCase() === String(email).toLowerCase());
}

// ---------- audit log ----------
export async function audit(actor, action, target, details = '') {
  await store.putShared(COLS.audit, { id: store.newId(), ts: Date.now(), actor: actor?.email || 'system', actorRole: actor?.role || '', action, target: String(target || ''), details: String(details || '').slice(0, 300) });
}

// ---------- roles ----------
export async function listRoles() {
  const saved = await list(COLS.roles);
  const map = new Map(DEFAULT_ROLES.map((r) => [r.id, r]));
  saved.forEach((r) => map.set(r.id, { ...map.get(r.id), ...r }));
  return [...map.values()];
}

// ---------- settings (commission rates, prices, limits, feature flags) ----------
export async function getSettings() {
  const rows = await list(COLS.settings);
  return rows.find((r) => r.id === 'platform') || null;
}

// ---------- server-side admin actions (Firebase mode → Cloud Functions callables) ----------
export async function callAdmin(name, data) {
  if (!isFirebaseConfigured) return null;
  const { getFunctions, httpsCallable } = await import('firebase/functions');
  const fn = httpsCallable(getFunctions(app, 'europe-west1'), name);
  const res = await fn(data);
  return res.data;
}

// ---------- catalog merge: seed data + admin overrides/deletions + partner listings ----------
export function mergeCatalog(seed, shared, uid) {
  const byId = new Map(seed.map((x) => [x.id, { ...x, status: 'approved', seed: true }]));
  shared.forEach((x) => byId.set(x.id, { ...(byId.get(x.id) || {}), ...x }));
  return [...byId.values()].filter((x) => !x.deleted && (x.status === 'approved' || !x.status || x.ownerUid === uid));
}

export function adminCatalog(seed, shared) {
  const byId = new Map(seed.map((x) => [x.id, { ...x, status: 'approved', seed: true }]));
  shared.forEach((x) => byId.set(x.id, { ...(byId.get(x.id) || {}), ...x }));
  return [...byId.values()].filter((x) => !x.deleted);
}
