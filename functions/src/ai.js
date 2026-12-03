// Secure AI proxy: the Gemini key stays on the server, every call requires a Firebase ID token,
// only whitelisted Gemini endpoints are allowed, and each user has a daily quota.
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue } from 'firebase-admin/firestore';
import { db, REGION } from './common.js';

const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');
const ALLOWED = /^models\/[a-z0-9.\-]+:(generateContent|embedContent)$/;
const DAILY_LIMIT = 300; // requests per user per day (free tier protection)

export const ai = onRequest({ secrets: [GEMINI_API_KEY], cors: true, region: REGION, memory: '256MiB' }, async (req, res) => {
  if (req.method !== 'POST') return res.status(405).send('Method not allowed');
  let uid;
  try { ({ uid } = await getAuth().verifyIdToken((req.headers.authorization || '').replace('Bearer ', ''))); }
  catch { return res.status(401).send('Unauthorized'); }
  try {
    const { path, body } = req.body || {};
    if (!ALLOWED.test(path || '')) return res.status(400).send('Endpoint not allowed');
    const user = (await db().doc(`users/${uid}`).get()).data();
    if (user?.status === 'blocked') return res.status(403).send('Blocked');

    const day = new Date().toISOString().slice(0, 10);
    const ref = db().doc(`usage/${uid}_${day}`);
    const snap = await ref.get();
    if ((snap.data()?.count || 0) >= DAILY_LIMIT) return res.status(429).send('Daily AI limit reached');
    await ref.set({ count: FieldValue.increment(1), uid, day }, { merge: true });

    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/${path}?key=${GEMINI_API_KEY.value()}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    });
    res.status(r.status).type('application/json').send(await r.text());
  } catch (e) {
    console.error(e);
    res.status(500).send('AI proxy error');
  }
});
