// Data layer: Firestore when configured (users/{uid}/{collection}/{id}), otherwise localStorage.
import { collection, doc, getDoc, getDocs, setDoc, deleteDoc, writeBatch, onSnapshot, query, orderBy, limit as qLimit, addDoc, where } from 'firebase/firestore';
import { db, isFirebaseConfigured } from './firebase';

const lsKey = (uid, col) => `uzedex.${uid}.${col}`;
const lsRead = (uid, col) => { try { return JSON.parse(localStorage.getItem(lsKey(uid, col))) || []; } catch { return []; } };
const lsWrite = (uid, col, rows) => localStorage.setItem(lsKey(uid, col), JSON.stringify(rows));

export const newId = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));

// Firestore rejects `undefined` values; strip them.
const clean = (o) => JSON.parse(JSON.stringify(o));

export async function list(uid, col) {
  if (!isFirebaseConfigured) return lsRead(uid, col);
  const snap = await getDocs(collection(db, 'users', uid, col));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function put(uid, col, row) {
  const r = clean(row);
  if (!isFirebaseConfigured) {
    const rows = lsRead(uid, col);
    const i = rows.findIndex((x) => x.id === r.id);
    if (i >= 0) rows[i] = r; else rows.push(r);
    lsWrite(uid, col, rows);
    return r;
  }
  const { id, ...data } = r;
  await setDoc(doc(db, 'users', uid, col, id), data);
  return r;
}

export async function putMany(uid, col, rowsIn) {
  const rowsC = rowsIn.map(clean);
  if (!isFirebaseConfigured) {
    const rows = lsRead(uid, col);
    for (const r of rowsC) {
      const i = rows.findIndex((x) => x.id === r.id);
      if (i >= 0) rows[i] = r; else rows.push(r);
    }
    lsWrite(uid, col, rows);
    return;
  }
  for (let i = 0; i < rowsC.length; i += 400) {
    const b = writeBatch(db);
    rowsC.slice(i, i + 400).forEach(({ id, ...data }) => b.set(doc(db, 'users', uid, col, id), data));
    await b.commit();
  }
}

export async function remove(uid, col, id) {
  if (!isFirebaseConfigured) { lsWrite(uid, col, lsRead(uid, col).filter((x) => x.id !== id)); return; }
  await deleteDoc(doc(db, 'users', uid, col, id));
}

export async function removeAll(uid, cols) {
  for (const col of cols) {
    if (!isFirebaseConfigured) { localStorage.removeItem(lsKey(uid, col)); continue; }
    const rows = await list(uid, col);
    for (let i = 0; i < rows.length; i += 400) {
      const b = writeBatch(db);
      rows.slice(i, i + 400).forEach((r) => b.delete(doc(db, 'users', uid, col, r.id)));
      await b.commit();
    }
  }
}

// ---------------- Shared (cross-user) collections ----------------
// Marketplace items (lessons, internships, events, teams), applications and team chat live in
// top-level collections so every user (and organisations / HR) can see them.

const shKey = (col) => `uzedex.shared.${col}`;
const shRead = (col) => { try { return JSON.parse(localStorage.getItem(shKey(col))) || []; } catch { return []; } };
const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('uzedex-shared') : null;
// BroadcastChannel only reaches *other* tabs, so same-tab listeners use a local event bus.
const localBus = typeof EventTarget !== 'undefined' ? new EventTarget() : null;
const notify = (col) => { bc?.postMessage({ col }); localBus?.dispatchEvent(new CustomEvent('change', { detail: col })); };

export async function listShared(col) {
  if (!isFirebaseConfigured) return shRead(col);
  const snap = await getDocs(collection(db, col));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Shared rows where field == value (Firebase: a filtered query, so rules can scope reads per user)
export async function queryShared(col, field, value) {
  if (!isFirebaseConfigured) return shRead(col).filter((x) => x[field] === value);
  const snap = await getDocs(query(collection(db, col), where(field, '==', value)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

// Single shared document (Firebase mode reads only that doc, so per-document security rules apply)
export async function getShared(col, id) {
  if (!isFirebaseConfigured) return shRead(col).find((x) => x.id === id) || null;
  const snap = await getDoc(doc(db, col, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function putShared(col, row) {
  const r = clean(row);
  if (!isFirebaseConfigured) {
    const rows = shRead(col);
    const i = rows.findIndex((x) => x.id === r.id);
    if (i >= 0) rows[i] = r; else rows.push(r);
    localStorage.setItem(shKey(col), JSON.stringify(rows));
    notify(col);
    return r;
  }
  const { id, ...data } = r;
  await setDoc(doc(db, col, id), data);
  return r;
}

// Real-time chat messages: teams/{teamId}/messages
export function subscribeMessages(teamId, cb) {
  const col = `chat.${teamId}`;
  if (!isFirebaseConfigured) {
    const emit = () => cb(shRead(col).sort((a, b) => a.ts - b.ts));
    emit();
    const onStorage = (e) => e.key === shKey(col) && emit();
    const onBc = (e) => e.data?.col === col && emit();
    const onLocal = (e) => e.detail === col && emit();
    window.addEventListener('storage', onStorage);
    bc?.addEventListener('message', onBc);
    localBus?.addEventListener('change', onLocal);
    return () => { window.removeEventListener('storage', onStorage); bc?.removeEventListener('message', onBc); localBus?.removeEventListener('change', onLocal); };
  }
  const q = query(collection(db, 'teams', teamId, 'messages'), orderBy('ts', 'asc'), qLimit(300));
  return onSnapshot(q, (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))));
}

export async function sendMessage(teamId, msg) {
  const m = clean({ ...msg, ts: msg.ts || Date.now() });
  if (!isFirebaseConfigured) {
    const col = `chat.${teamId}`;
    const rows = shRead(col);
    rows.push({ id: newId(), ...m });
    localStorage.setItem(shKey(col), JSON.stringify(rows.slice(-300)));
    notify(col);
    return;
  }
  await addDoc(collection(db, 'teams', teamId, 'messages'), m);
}

export async function seedMessagesIfEmpty(teamId, msgs) {
  if (isFirebaseConfigured) return; // real projects start empty
  const col = `chat.${teamId}`;
  if (shRead(col).length) return;
  localStorage.setItem(shKey(col), JSON.stringify(msgs.map((m) => ({ id: newId(), ...m }))));
  notify(col);
}

export async function removeShared(col, id) {
  if (!isFirebaseConfigured) {
    localStorage.setItem(shKey(col), JSON.stringify(shRead(col).filter((x) => x.id !== id)));
    notify(col);
    return;
  }
  await deleteDoc(doc(db, col, id));
}

export async function putManyShared(col, rowsIn) {
  const rows = rowsIn.map(clean);
  if (!isFirebaseConfigured) {
    const map = new Map(shRead(col).map((r) => [r.id, r]));
    rows.forEach((r) => map.set(r.id, r));
    localStorage.setItem(shKey(col), JSON.stringify([...map.values()]));
    notify(col);
    return;
  }
  for (let i = 0; i < rows.length; i += 400) {
    const b = writeBatch(db);
    rows.slice(i, i + 400).forEach(({ id, ...data }) => b.set(doc(db, col, id), data));
    await b.commit();
  }
}

export async function listMessages(teamId) {
  if (!isFirebaseConfigured) return shRead(`chat.${teamId}`);
  const snap = await getDocs(collection(db, 'teams', teamId, 'messages'));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export async function deleteMessage(teamId, msgId) {
  if (!isFirebaseConfigured) {
    const col = `chat.${teamId}`;
    localStorage.setItem(shKey(col), JSON.stringify(shRead(col).filter((m) => m.id !== msgId)));
    notify(col);
    return;
  }
  await deleteDoc(doc(db, 'teams', teamId, 'messages', msgId));
}

// Simple pub/sub for shared collections (used by the admin panel and announcement banner).
export function onSharedChange(cb) {
  const h = (e) => cb(e.detail);
  const hb = (e) => cb(e.data?.col);
  localBus?.addEventListener('change', h); bc?.addEventListener('message', hb);
  return () => { localBus?.removeEventListener('change', h); bc?.removeEventListener('message', hb); };
}
