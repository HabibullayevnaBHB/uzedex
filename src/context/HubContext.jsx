// Career & community hub state: profile/CV, plan, payments, enrolments, applications, teams,
// and partner (organisation) listings. Catalog = demo seed + items partners create.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import * as store from '../lib/store';
import { isFirebaseConfigured } from '../lib/firebase';
import { LESSONS, INTERNSHIPS, EVENTS, TEAMS, MENTORS, ORGS } from '../data/marketplace';
import { PLANS, FREE_LIMITS, PRO_LESSON_DISCOUNT, EVENT_COMMISSION, LESSON_COMMISSION, tierRate, split, applySettings } from '../lib/commerce';
import { mergeCatalog, getSettings, setUserPlan, COLS } from '../services/platform';

const Ctx = createContext(null);
const EMPTY_PROFILE = { id: 'main', headline: '', about: '', city: '', phone: '', education: [], experience: [], projects: [], links: '', extraSkills: [], plan: 'free', planUntil: null, joinedTeams: [], orgTier: 'standard' };

export function HubProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [payments, setPayments] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [applications, setApplications] = useState([]);
  const [shared, setShared] = useState({ lessons: [], internships: [], events: [], teams: [], mentors: [], orgs: [] });
  const [settingsVer, setSettingsVer] = useState(0);
  const [announcements, setAnnouncements] = useState([]);
  const [maintenance, setMaintenance] = useState(false);

  // Applications: everyone in demo mode; in Firebase mode students read their own, HR their organisation's,
  // staff all (matches firestore.rules).
  const role = user?.role || 'student';
  const appsQuery = useCallback(() => {
    if (!isFirebaseConfigured || ['superadmin', 'admin', 'moderator', 'finance', 'support'].includes(role)) return store.listShared('applications');
    if (role === 'hr' && user?.orgId) return store.queryShared('applications', 'orgId', user.orgId);
    return store.queryShared('applications', 'applicantUid', uid);
  }, [role, uid, user?.orgId]);

  const reload = useCallback(async () => {
    if (!uid) return;
    const [pr, pay, en, reg, apps, l, i, e, t, mt, st, ann, og] = await Promise.all([
      store.list(uid, 'profile'), store.list(uid, 'payments'), store.list(uid, 'enrollments'), store.list(uid, 'registrations'),
      appsQuery(), store.listShared('lessons'), store.listShared('internships'), store.listShared('events'), store.listShared('teams'),
      store.listShared('mentors'), getSettings(), store.listShared(COLS.announcements), store.listShared(COLS.orgs)
    ]);
    applySettings(st); setSettingsVer((v) => v + 1); setMaintenance(!!st?.maintenance);
    setAnnouncements(ann.filter((a) => a.active && (!a.until || a.until > Date.now())).sort((a, b) => b.ts - a.ts));
    setProfile({ ...EMPTY_PROFILE, ...(pr.find((x) => x.id === 'main') || {}) });
    setPayments(pay.sort((a, b) => b.ts - a.ts));
    setEnrollments(en); setRegistrations(reg);
    setApplications(apps.sort((a, b) => b.ts - a.ts));
    setShared({ lessons: l, internships: i, events: e, teams: t, mentors: mt, orgs: og });
  }, [uid, appsQuery]);
  useEffect(() => { reload(); }, [reload]);

  // Pro = own subscription, or a plan granted by an admin (users registry → grantedPlan)
  const isPro = (profile.plan !== 'free' && (!profile.planUntil || profile.planUntil > Date.now())) || !!user?.grantedPlan;
  const saveProfile = async (p) => { const next = { ...profile, ...p, id: 'main' }; setProfile(next); await store.put(uid, 'profile', next); return next; };

  // Seed catalog + admin edits/deletions + partner listings (pending ones visible only to their owner).
  const catalog = useMemo(() => ({
    mentors: mergeCatalog(MENTORS, shared.mentors, uid),
    // organisations: seed + admin-managed (blocked ones hidden)
    orgs: [...new Map([...ORGS, ...shared.orgs].map((o) => [o.id, o])).values()].filter((o) => o.status !== 'blocked'),
    lessons: mergeCatalog(LESSONS, shared.lessons, uid).sort((a, b) => a.start - b.start),
    internships: mergeCatalog(INTERNSHIPS, shared.internships, uid).reverse(),
    events: mergeCatalog(EVENTS, shared.events, uid).sort((a, b) => a.start - b.start),
    teams: mergeCatalog(TEAMS, shared.teams, uid).reverse()
  }), [shared, uid]);

  const orgName = (orgId, fallback) => [...shared.orgs, ...ORGS].find((o) => o.id === orgId)?.name || fallback || orgId;

  // ---- payments (demo checkout; replace with Payme/Click merchant API on the server) ----
  const pay = async ({ kind, itemId, title, amount, rate, method }) => {
    const s = split(amount, rate);
    const row = { id: store.newId(), kind, itemId, title, method, ...s, ts: Date.now(), status: 'paid' };
    await store.put(uid, 'payments', row);
    // platform ledger (admin finance, payouts). In production this row is written by the payment webhook.
    const item = [...catalog.events, ...catalog.lessons].find((x) => x.id === itemId);
    await store.putShared(COLS.transactions, { ...row, title: typeof title === 'object' ? title.uz : title, userId: uid, orgId: item?.orgId || null, mentorId: item?.mentorId || null });
    setPayments((p) => [row, ...p]);
    return row;
  };

  const lessonPrice = (lesson) => Math.round(lesson.price * (isPro ? 1 - PRO_LESSON_DISCOUNT : 1));

  const enroll = async (lesson, method) => {
    const amount = lessonPrice(lesson);
    if (amount > 0) await pay({ kind: 'lesson', itemId: lesson.id, title: lesson.title, amount, rate: LESSON_COMMISSION, method });
    const row = { id: lesson.id, lessonId: lesson.id, ts: Date.now(), paid: amount };
    await store.put(uid, 'enrollments', row);
    setEnrollments((e) => [...e.filter((x) => x.id !== row.id), row]);
  };

  const registerEvent = async (event, method) => {
    if (event.price > 0) await pay({ kind: 'event', itemId: event.id, title: event.title, amount: event.price, rate: EVENT_COMMISSION, method });
    const row = { id: event.id, eventId: event.id, ts: Date.now(), ticket: `UZX-${event.id.toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}` };
    await store.put(uid, 'registrations', row);
    setRegistrations((r) => [...r.filter((x) => x.id !== row.id), row]);
    return row;
  };

  const upgrade = async (planId, method) => {
    const plan = PLANS[planId];
    await pay({ kind: 'pro', itemId: planId, title: { uz: `Uzedex Pro (${plan.period === 'year' ? 'yillik' : 'oylik'})`, ru: `Uzedex Pro (${plan.period === 'year' ? 'годовой' : 'месячный'})`, en: `Uzedex Pro (${plan.period === 'year' ? 'yearly' : 'monthly'})` }, amount: plan.price, rate: 1, method });
    const days = plan.period === 'year' ? 365 : 30;
    await saveProfile({ plan: planId, planUntil: Date.now() + days * 86400000 });
    await setUserPlan(uid, planId);
  };
  const cancelPro = async () => { await saveProfile({ plan: 'free', planUntil: null }); await setUserPlan(uid, 'free'); };

  // ---- applications (shared, so the organisation's HR sees them in the partner cabinet) ----
  const myApplications = applications.filter((a) => a.applicantUid === uid);
  const month = new Date().toISOString().slice(0, 7);
  const analysesThisMonth = profile.analyses?.month === month ? profile.analyses.n : 0;
  const canAnalyze = isPro || analysesThisMonth < FREE_LIMITS.cvAnalyses;
  const countAnalysis = () => saveProfile({ analyses: { month, n: analysesThisMonth + 1 } });

  const apply = async ({ target, analysis }) => {
    const row = {
      id: store.newId(), applicantUid: uid, applicantName: user.displayName || user.email, applicantEmail: user.email,
      headline: profile.headline, targetType: target.kind, targetId: target.id, title: target.title, orgName: target.org,
      orgId: target.orgId || null, score: analysis.score, strengths: analysis.strengths, gaps: analysis.gaps,
      summaryForHR: analysis.summaryForHR || '', pro: isPro, status: 'sent', ts: Date.now()
    };
    await store.putShared('applications', row);
    setApplications((a) => [row, ...a]);
    return row;
  };
  const setApplicationStatus = async (app, status) => {
    const next = { ...app, status, updated: Date.now() };
    await store.putShared('applications', next);
    setApplications((a) => a.map((x) => (x.id === app.id ? next : x)));
  };

  // ---- teams ----
  const createdTeams = shared.teams.filter((t) => t.ownerUid === uid).length;
  const canCreateTeam = isPro || createdTeams < FREE_LIMITS.teamsCreated;
  const joinTeam = (id) => saveProfile({ joinedTeams: [...new Set([...(profile.joinedTeams || []), id])] });
  const leaveTeam = (id) => saveProfile({ joinedTeams: (profile.joinedTeams || []).filter((x) => x !== id) });
  const createTeam = async ({ name, goal, skills, emoji }) => {
    const row = { id: store.newId(), name, goal, skills, emoji: emoji || '🎯', members: 1, max: 30, ownerUid: uid, status: 'approved', ts: Date.now() };
    await store.putShared('teams', row);
    setShared((s) => ({ ...s, teams: [row, ...s.teams] }));
    await joinTeam(row.id);
    return row;
  };

  // ---- partner (organisation) listings ----
  const postListing = async (col, data) => {
    // partner listings go to moderation first (admin → Moderation)
    const row = { id: store.newId(), ownerUid: uid, ...data, status: 'pending', ts: Date.now() };
    await store.putShared(col, row);
    setShared((s) => ({ ...s, [col]: [row, ...s[col]] }));
    return row;
  };

  const value = {
    profile, saveProfile, isPro, payments, enrollments, registrations, applications, myApplications,
    catalog, orgName, lessonPrice, enroll, registerEvent, upgrade, cancelPro, pay,
    canAnalyze, analysesThisMonth, countAnalysis, apply, setApplicationStatus,
    canCreateTeam, joinTeam, leaveTeam, createTeam, postListing, tierRate, reload, announcements, settingsVer, maintenance
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useHub = () => useContext(Ctx);
