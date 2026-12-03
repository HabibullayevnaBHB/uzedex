// Admin session + data cache. Separate from the student session: the admin panel is opened
// only with a staff account (dedicated admin password). Every mutation is written to the audit log.
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import * as P from '../services/platform';
import { getShared } from '../lib/store';
import { can as canFn, isStaffRole } from '../services/permissions';
import { seedPlatform } from '../services/seed';
import { DEFAULT_SETTINGS, applySettings } from '../lib/commerce';

const Ctx = createContext(null);
const KEY = 'uzedex.adminSession';
// Demo-mode super admin (set your own in .env). In Firebase mode the admin is a real Firebase
// user whose users/{uid}.role is a staff role — see README "Admin".
const ADMIN_EMAIL = import.meta.env.VITE_ADMIN_EMAIL || 'admin@uzedex.uz';
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || 'Uzedex@2026';

const COLLECTIONS = ['users', 'roles', 'orgs', 'contracts', 'transactions', 'payouts', 'audit', 'announcements', 'reports', 'mentors', 'lessons', 'internships', 'events', 'teams', 'applications'];

export function AdminProvider({ children }) {
  const [session, setSession] = useState(() => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } });
  const [data, setData] = useState(null);
  const [roles, setRoles] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const rows = await Promise.all(COLLECTIONS.map((c) => P.list(c)));
      setData(Object.fromEntries(COLLECTIONS.map((c, i) => [c, rows[i]])));
      setRoles(await P.listRoles());
      const st = await P.getSettings();
      setSettings({ ...DEFAULT_SETTINGS, ...(st || {}) });
      applySettings(st);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { if (session) load(); }, [session, load]);

  const login = async (email, password) => {
    if (!isFirebaseConfigured) await seedPlatform();
    let rec;
    if (isFirebaseConfigured) {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      rec = await getShared('users', cred.user.uid);
    } else if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD) {
      rec = { id: 'superadmin', email: ADMIN_EMAIL, name: 'Super Admin', role: 'superadmin', status: 'active' };
    } else {
      rec = await P.findUserByEmail(email);
      if (!rec || rec.passwordHash !== (await P.hashPassword(password))) throw Object.assign(new Error(), { code: 'bad' });
    }
    const allRoles = await P.listRoles();
    if (!rec || !isStaffRole(rec.role, allRoles)) { if (isFirebaseConfigured) await signOut(auth); throw Object.assign(new Error(), { code: 'notstaff' }); }
    if (rec.status === 'blocked') throw Object.assign(new Error(), { code: 'blocked' });
    const s = { uid: rec.id, email: rec.email, name: rec.name, role: rec.role, ts: Date.now() };
    sessionStorage.setItem(KEY, JSON.stringify(s));
    setSession(s);
    await P.audit(s, 'admin.login', s.email);
  };

  const logout = async () => {
    if (session) await P.audit(session, 'admin.logout', session.email);
    sessionStorage.removeItem(KEY); setSession(null); setData(null);
  };

  const can = (perm) => canFn(session, perm, roles);

  // Generic mutations with audit trail
  const saveRow = async (col, row, action, label, details) => {
    const saved = await P.save(col, row);
    await P.audit(session, action || `${col}.save`, label || row.name || row.title?.uz || row.title || row.email || saved.id, details);
    setData((d) => ({ ...d, [col]: [...(d[col] || []).filter((x) => x.id !== saved.id), saved] }));
    return saved;
  };
  const removeRow = async (col, row, label) => {
    await P.remove(col, row.id);
    await P.audit(session, `${col}.delete`, label || row.name || row.email || row.id);
    setData((d) => ({ ...d, [col]: (d[col] || []).filter((x) => x.id !== row.id) }));
  };
  const saveSettings = async (s) => {
    const next = { ...settings, ...s, id: 'platform' };
    await P.save('settings', next);
    await P.audit(session, 'settings.update', 'platform', Object.keys(s).join(', '));
    setSettings(next); applySettings(next);
  };
  const saveRole = async (role) => { await P.save('roles', role); await P.audit(session, 'role.save', role.id, role.permissions.join(',')); setRoles(await P.listRoles()); };
  const deleteRole = async (role) => { await P.remove('roles', role.id); await P.audit(session, 'role.delete', role.id); setRoles(await P.listRoles()); };
  const reseed = async () => { await seedPlatform({ force: true }); await P.audit(session, 'demo.seed', 'platform'); await load(); };

  return (
    <Ctx.Provider value={{ session, login, logout, can, data, roles, settings, loading, load, saveRow, removeRow, saveSettings, saveRole, deleteRole, reseed }}>
      {children}
    </Ctx.Provider>
  );
}

export const useAdmin = () => useContext(Ctx);
