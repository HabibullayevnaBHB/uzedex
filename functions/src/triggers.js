// Background jobs: registry doc for every new account, nightly contract expiry and payout calculation.
import * as functionsV1 from 'firebase-functions/v1';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { db, REGION, audit } from './common.js';

// New Firebase Auth account → users/{uid} registry document (role student, Free plan).
export const onUserCreated = functionsV1.region(REGION).auth.user().onCreate(async (user) => {
  const ref = db().doc(`users/${user.uid}`);
  if ((await ref.get()).exists) return;
  await ref.set({ email: user.email || null, name: user.displayName || user.email || '', role: 'student', status: 'active', plan: 'free', provider: user.providerData?.[0]?.providerId || 'password', createdAt: Date.now(), lastActive: Date.now() });
});

// Every night: expire ended contracts and recalculate the current month's partner payouts.
export const nightly = onSchedule({ schedule: 'every day 03:00', timeZone: 'Asia/Tashkent', region: REGION }, async () => {
  const now = Date.now();
  const ended = await db().collection('contracts').where('status', '==', 'active').where('end', '<', now).get();
  for (const d of ended.docs) { await d.ref.update({ status: 'expired' }); await audit(null, 'contract.expired', d.data().number); }

  const month = new Date(now).toISOString().slice(0, 7);
  const start = new Date(`${month}-01T00:00:00Z`).getTime();
  const tx = await db().collection('transactions').where('ts', '>=', start).where('status', '==', 'paid').get();
  const totals = {};
  tx.docs.map((d) => d.data()).filter((x) => x.net > 0 && (x.orgId || x.mentorId)).forEach((x) => {
    const payee = x.orgId ? `org:${x.orgId}` : `mentor:${x.mentorId}`;
    totals[payee] = (totals[payee] || 0) + x.net;
  });
  for (const [payee, amount] of Object.entries(totals)) {
    const id = `${payee.replace(':', '_')}_${month}`;
    const ref = db().doc(`payouts/${id}`);
    const cur = (await ref.get()).data();
    if (cur?.status === 'paid') continue;
    await ref.set({ payee, month, amount, status: 'pending' }, { merge: true });
  }
});
