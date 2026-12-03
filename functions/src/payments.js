// Payment webhook (Payme / Click / Uzum). The provider calls this endpoint after a successful charge;
// the server — not the browser — writes the ledger row and applies the commission split.
// Commission rules come from settings/platform (editable in the admin panel):
//   pro: 100% platform · event: eventCommission (10%) · lesson: lessonCommission (15%) · contract: per-contract rate (≤ 20%)
//
// This is an integration skeleton: plug in the provider's signature check (Payme uses Basic auth with the
// merchant key, Click uses an MD5 sign_string) where marked below.
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { db, REGION, audit } from './common.js';

const PAYMENT_WEBHOOK_SECRET = defineSecret('PAYMENT_WEBHOOK_SECRET');
const DEFAULTS = { eventCommission: 0.1, lessonCommission: 0.15, proMonth: 29000, proYear: 290000 };

export const paymentWebhook = onRequest({ region: REGION, secrets: [PAYMENT_WEBHOOK_SECRET] }, async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');
  // TODO(provider): replace with the provider's own signature verification.
  if (req.get('x-webhook-secret') !== PAYMENT_WEBHOOK_SECRET.value()) return res.status(401).send('Bad signature');

  const { provider, providerTxId, userId, kind, itemId, amount, orgId = null, mentorId = null, contractId = null } = req.body || {};
  if (!providerTxId || !userId || !['pro', 'event', 'lesson', 'contract'].includes(kind) || !(amount > 0)) return res.status(400).send('Bad payload');

  const ref = db().doc(`transactions/${provider}_${providerTxId}`); // idempotent: retries don't double-charge
  if ((await ref.get()).exists) return res.json({ ok: true, duplicate: true });

  const s = { ...DEFAULTS, ...((await db().doc('settings/platform').get()).data() || {}) };
  let rate = 1;
  if (kind === 'event') rate = s.eventCommission;
  if (kind === 'lesson') rate = s.lessonCommission;
  if (kind === 'contract') rate = Math.min(0.2, (await db().doc(`contracts/${contractId}`).get()).data()?.rate ?? 0.1);
  const fee = Math.round(amount * rate);

  await ref.set({ kind, itemId, userId, orgId, mentorId, contractId, gross: amount, fee, net: kind === 'pro' || kind === 'contract' ? 0 : amount - fee, method: provider, status: 'paid', ts: Date.now() });

  if (kind === 'pro') {
    const yearly = amount >= s.proYear;
    await db().doc(`users/${userId}`).set({ plan: yearly ? 'pro_year' : 'pro_month', planSince: Date.now() }, { merge: true });
    await db().doc(`users/${userId}/profile/main`).set({ plan: yearly ? 'pro_year' : 'pro_month', planUntil: Date.now() + (yearly ? 365 : 30) * 86400000 }, { merge: true });
  }
  await audit(null, 'payment.received', `${kind}:${itemId || ''}`, `${amount} (${provider})`);
  res.json({ ok: true });
});
