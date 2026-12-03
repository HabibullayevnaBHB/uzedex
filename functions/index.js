// Uzedex Cloud Functions (region europe-west1)
//   ai              — Gemini proxy (key stays on the server, per-user daily quota)
//   admin*          — admin panel callables: create / role / block / password / delete users
//   paymentWebhook  — Payme/Click webhook → ledger row with commission split
//   onUserCreated   — users/{uid} registry document for every new account
//   nightly         — contract expiry + monthly partner payouts
//
// Deploy:
//   firebase functions:secrets:set GEMINI_API_KEY
//   firebase functions:secrets:set PAYMENT_WEBHOOK_SECRET
//   firebase deploy --only functions,firestore:rules
import { initializeApp } from 'firebase-admin/app';

initializeApp();

export { ai } from './src/ai.js';
export { adminCreateUser, adminSetRole, adminSetDisabled, adminSetPassword, adminDeleteUser } from './src/admin.js';
export { paymentWebhook } from './src/payments.js';
export { onUserCreated, nightly } from './src/triggers.js';
