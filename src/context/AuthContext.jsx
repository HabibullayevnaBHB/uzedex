import { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword,
  signInWithPopup, signInWithRedirect, getRedirectResult, signOut, updateProfile, sendPasswordResetEmail, deleteUser
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import { upsertUserRecord, findUserByEmail, hashPassword, getSettings } from '../services/platform';

class AuthError extends Error { constructor(code) { super(code); this.code = code; } }

const AuthCtx = createContext(null);
const DEMO_KEY = 'uzedex.demoUser';

// When Firebase keys are not set, the app runs in "demo mode": a local-only account stored in
// the browser, so the product can still be shown end-to-end. With keys, real Firebase Auth is used.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = loading

  useEffect(() => {
    if (!isFirebaseConfigured) {
      try { setUser(JSON.parse(localStorage.getItem(DEMO_KEY)) || null); } catch { setUser(null); }
      return;
    }
    getRedirectResult(auth).catch((e) => console.warn('[uzedex] Google redirect:', e.code));
    return onAuthStateChanged(auth, async (u) => {
      if (!u) return setUser(null);
      const base = { uid: u.uid, email: u.email, displayName: u.displayName, photoURL: u.photoURL, provider: u.providerData?.[0]?.providerId || 'password' };
      try { setUser(await attachRecord(base)); }
      catch (e) {
        if (e.code === 'auth/user-disabled') { await signOut(auth); setUser(null); return; }
        // Registry unavailable (e.g. Firestore not created yet or rules not deployed): keep the user signed in.
        console.warn('[uzedex] users registry unavailable:', e.code || e.message);
        setUser({ ...base, role: 'student', orgId: null, grantedPlan: null });
      }
    });
  }, []);

  // Every sign-in goes through the users registry: blocked accounts are refused,
  // the role (student / hr / mentor / staff) is attached to the session.
  const attachRecord = async (u) => {
    const rec = await upsertUserRecord(u);
    if (rec.status === 'blocked') throw new AuthError('auth/user-disabled');
    return { ...u, role: rec.role, orgId: rec.orgId || null, grantedPlan: rec.grantedPlan || null };
  };

  const demoLogin = async (email, name, password, isSignup) => {
    const rec = await findUserByEmail(email);
    if (isSignup) {
      const st = await getSettings();
      if (st && st.registrationOpen === false) throw new AuthError('auth/registration-closed');
      if (rec) throw new AuthError('auth/email-already-in-use');
    } else if (rec?.passwordHash && password != null && rec.passwordHash !== (await hashPassword(password))) {
      throw new AuthError('auth/invalid-credential');
    }
    const base = { uid: rec?.id || 'demo-' + btoa(unescape(encodeURIComponent(email))).replace(/[^a-z0-9]/gi, '').slice(0, 16), email, displayName: rec?.name || name || email.split('@')[0], provider: 'demo' };
    const u = await attachRecord(base);
    if (isSignup && password) {
      const { putShared } = await import('../lib/store');
      const r2 = await findUserByEmail(email);
      await putShared('users', { ...r2, passwordHash: await hashPassword(password) });
    }
    localStorage.setItem(DEMO_KEY, JSON.stringify(u));
    setUser(u);
    return u;
  };

  const value = {
    user,
    loading: user === undefined,
    demo: !isFirebaseConfigured,
    async signUp(email, password, name) {
      if (!isFirebaseConfigured) return demoLogin(email, name, password, true);
      const st = await getSettings().catch(() => null);
      if (st && st.registrationOpen === false) throw new AuthError('auth/registration-closed');
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      if (name) await updateProfile(cred.user, { displayName: name });
      setUser(await attachRecord({ uid: cred.user.uid, email, displayName: name, provider: 'password' }));
    },
    async signIn(email, password) {
      if (!isFirebaseConfigured) return demoLogin(email, null, password, false);
      await signInWithEmailAndPassword(auth, email, password);
    },
    async signInGoogle() {
      if (!isFirebaseConfigured) return demoLogin('demo.student@uzedex.app', 'Demo Student');
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (e) {
        // Popup blocked (mobile in-app browsers, strict COOP, Safari) → full-page redirect instead.
        if (['auth/popup-blocked', 'auth/operation-not-supported-in-environment', 'auth/web-storage-unsupported'].includes(e.code)) return signInWithRedirect(auth, googleProvider);
        throw e;
      }
    },
    async resetPassword(email) {
      if (!isFirebaseConfigured) return;
      await sendPasswordResetEmail(auth, email);
    },
    async logout() {
      if (!isFirebaseConfigured) { localStorage.removeItem(DEMO_KEY); setUser(null); return; }
      await signOut(auth);
    },
    async deleteAccount() {
      if (!isFirebaseConfigured) { localStorage.removeItem(DEMO_KEY); setUser(null); return; }
      await deleteUser(auth.currentUser);
    },
    async getIdToken() {
      return isFirebaseConfigured && auth.currentUser ? auth.currentUser.getIdToken() : null;
    }
  };
  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export const useAuth = () => useContext(AuthCtx);

// Maps Firebase error codes to i18n keys.
export function authErrorKey(err) {
  const c = err?.code || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'auth.err.credentials';
  if (c.includes('email-already-in-use')) return 'auth.err.exists';
  if (c.includes('weak-password')) return 'auth.err.weak';
  if (c.includes('invalid-email')) return 'auth.err.email';
  if (c.includes('popup-closed')) return 'auth.err.popup';
  if (c.includes('network')) return 'auth.err.network';
  if (c.includes('requires-recent-login')) return 'auth.err.recent';
  if (c.includes('user-disabled')) return 'auth.err.blocked';
  if (c.includes('registration-closed')) return 'auth.err.closed';
  return 'auth.err.generic';
}
