// Admin callables used by the admin panel in Firebase mode (src/pages/admin/Users.jsx).
// Firebase Auth accounts can only be created/disabled/deleted with the Admin SDK, so these run on the server.
// Every call checks the caller's permission and writes the audit log.
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { getAuth } from 'firebase-admin/auth';
import { db, REGION, requirePerm, roleDef, audit } from './common.js';

const opts = { region: REGION, cors: true };

// Assigning a staff role needs staff.manage; only a superadmin can create another superadmin.
async function checkRoleAssign(me, role) {
  const def = await roleDef(role);
  if (def.staff) await requirePerm({ uid: me.uid }, 'staff.manage');
  if (role === 'superadmin' && me.role !== 'superadmin') throw new HttpsError('permission-denied', 'Only a superadmin can assign superadmin');
}

export const adminCreateUser = onCall(opts, async ({ auth, data }) => {
  const me = await requirePerm(auth, 'users.create');
  const { email, password, name, role = 'student', plan = 'free', orgId = null } = data || {};
  if (!email || !password || password.length < 6) throw new HttpsError('invalid-argument', 'Email and a 6+ char password are required');
  await checkRoleAssign(me, role);
  const u = await getAuth().createUser({ email, password, displayName: name });
  await getAuth().setCustomUserClaims(u.uid, { role });
  await db().doc(`users/${u.uid}`).set({ email, name, role, plan, grantedPlan: plan === 'free' ? null : plan, orgId, status: 'active', provider: 'password', createdAt: Date.now(), createdBy: me.email });
  await audit(me, 'user.create', `${email} (${role})`);
  return { uid: u.uid };
});

export const adminSetRole = onCall(opts, async ({ auth, data }) => {
  const me = await requirePerm(auth, 'users.edit');
  const { uid, role } = data || {};
  if (uid === auth.uid) throw new HttpsError('failed-precondition', 'You cannot change your own role');
  const target = (await db().doc(`users/${uid}`).get()).data();
  if (target?.role === 'superadmin' && me.role !== 'superadmin') throw new HttpsError('permission-denied', 'Cannot modify a superadmin');
  if ((await roleDef(target?.role)).staff) await requirePerm(auth, 'staff.manage');
  await checkRoleAssign(me, role);
  await getAuth().setCustomUserClaims(uid, { role });
  await db().doc(`users/${uid}`).set({ role }, { merge: true });
  await audit(me, 'user.role', target?.email || uid, `${target?.role} → ${role}`);
  return { ok: true };
});

export const adminSetDisabled = onCall(opts, async ({ auth, data }) => {
  const me = await requirePerm(auth, 'users.edit');
  const { uid, disabled } = data || {};
  if (uid === auth.uid) throw new HttpsError('failed-precondition', 'You cannot block yourself');
  await getAuth().updateUser(uid, { disabled: !!disabled });
  if (disabled) await getAuth().revokeRefreshTokens(uid);
  await db().doc(`users/${uid}`).set({ status: disabled ? 'blocked' : 'active' }, { merge: true });
  await audit(me, disabled ? 'user.block' : 'user.unblock', uid);
  return { ok: true };
});

export const adminSetPassword = onCall(opts, async ({ auth, data }) => {
  const me = await requirePerm(auth, 'users.edit');
  const { uid, password } = data || {};
  if (!password || password.length < 6) throw new HttpsError('invalid-argument', 'Password too short');
  await getAuth().updateUser(uid, { password });
  await audit(me, 'user.password', uid);
  return { ok: true };
});

export const adminDeleteUser = onCall(opts, async ({ auth, data }) => {
  const me = await requirePerm(auth, 'users.delete');
  const { uid } = data || {};
  if (uid === auth.uid) throw new HttpsError('failed-precondition', 'You cannot delete yourself');
  const target = (await db().doc(`users/${uid}`).get()).data();
  if (target?.role === 'superadmin') throw new HttpsError('permission-denied', 'Cannot delete a superadmin');
  await getAuth().deleteUser(uid).catch(() => {});
  await db().recursiveDelete(db().doc(`users/${uid}`)); // profile, notes, cards, payments...
  await audit(me, 'user.delete', target?.email || uid);
  return { ok: true };
});
