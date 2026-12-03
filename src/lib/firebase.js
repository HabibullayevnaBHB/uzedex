import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore';

const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Firebase is "configured" only when real values (not the .env.example placeholders) are present.
export const isFirebaseConfigured = Boolean(
  cfg.apiKey && cfg.projectId && cfg.appId && !String(cfg.apiKey).startsWith('your_')
);

export let app = null;
export let auth = null;
export let db = null;
export let googleProvider = null;

if (isFirebaseConfigured) {
  app = initializeApp(cfg);
  auth = getAuth(app);
  // Offline-first: Firestore keeps a local IndexedDB cache and syncs when the network returns.
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() })
  });
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}
