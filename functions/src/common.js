// Shared server helpers: Firestore handle, role/permission checks (mirror of src/services/permissions.js), audit log.
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { HttpsError } from 'firebase-functions/v2/https';

export const db = () => getFirestore();
export const REGION = 'europe-west1';

export const PERMISSIONS = ['dashboard.view', 'users.view', 'users.create', 'users.edit', 'users.delete', 'staff.manage', 'roles.manage', 'orgs.manage', 'contracts.manage', 'finance.view', 'finance.refund', 'finance.payouts', 'content.moderate', 'announcements.manage', 'audit.view', 'settings.manage'];
export const DEFAULT_ROLES = {
  superadmin: { staff: true, permissions: PERMISSIONS },
  admin: { staff: true, permissions: PERMISSIONS.filter((p) => p !== 'roles.manage') },
  moderator: { staff: true, permissions: ['dashboard.view', 'users.view', 'users.edit', 'content.moderate', 'announcements.manage'] },
  finance: { staff: true, permissions: ['dashboard.view', 'finance.view', 'finance.refund', 'finance.payouts', 'contracts.manage', 'orgs.manage'] },
  support: { staff: true, permissions: ['dashboard.view', 'users.view', 'users.edit'] },
  hr: { staff: false, permissions: [] }, mentor: { staff: false, permissions: [] }, student: { staff: false, permissions: [] }
};

export async function roleDef(roleId) {
  const snap = await db().doc(`roles/${roleId}`).get();
  return snap.exists ? { ...DEFAULT_ROLES[roleId], ...snap.data() } : DEFAULT_ROLES[roleId] || { staff: false, permissions: [] };
}

// Throws unless the caller is an active staff member holding `perm`. Returns the caller's record.
export async function requirePerm(auth, perm) {
  if (!auth) throw new HttpsError('unauthenticated', 'Sign in required');
  const snap = await db().doc(`users/${auth.uid}`).get();
  const me = snap.data();
  if (!me || me.status === 'blocked') throw new HttpsError('permission-denied', 'Account not allowed');
  if (me.role === 'superadmin') return { uid: auth.uid, ...me };
  const def = await roleDef(me.role);
  if (!def.staff || !def.permissions.includes(perm)) throw new HttpsError('permission-denied', `Missing permission ${perm}`);
  return { uid: auth.uid, ...me };
}

export async function audit(actor, action, target, details = '') {
  await db().collection('audit').add({ ts: Date.now(), actor: actor?.email || 'system', actorRole: actor?.role || 'system', action, target: String(target || ''), details: String(details || '').slice(0, 300), server: true, createdAt: FieldValue.serverTimestamp() });
}
