// Monetisation rules of Uzedex (single source of truth used by UI, partner cabinet and admin).
// Values are defaults; the admin panel (Settings) overrides them at runtime via applySettings().
export const PLANS = {
  free: { id: 'free', price: 0 },
  pro_month: { id: 'pro_month', price: 29000, period: 'month' },
  pro_year: { id: 'pro_year', price: 290000, period: 'year' } // 2 months free vs monthly
};

export const FREE_LIMITS = { cvAnalyses: 3, teamsCreated: 1, aiNotesPerMonth: 30 };
export let PRO_LESSON_DISCOUNT = 0.2;

// Commission model
export let EVENT_COMMISSION = 0.10; // 10% of every paid event ticket
export const CONTRACT_TIERS = [
  { id: 'basic', rate: 0.10 },    // listing + applicant flow
  { id: 'standard', rate: 0.15 }, // + AI candidate ranking, featured placement
  { id: 'premium', rate: 0.20 }   // + dedicated talent programme, hiring events, branding
];
export let LESSON_COMMISSION = 0.15; // mentor contract, standard tier (assumption, configurable)

export const DEFAULT_SETTINGS = {
  id: 'platform', proMonth: 29000, proYear: 290000, eventCommission: 0.1, lessonCommission: 0.15,
  tierBasic: 0.1, tierStandard: 0.15, tierPremium: 0.2, proLessonDiscount: 0.2,
  freeCvAnalyses: 3, freeTeams: 1, freeAiNotes: 30, registrationOpen: true, maintenance: false
};

export function applySettings(s) {
  if (!s) return;
  const v = { ...DEFAULT_SETTINGS, ...s };
  PLANS.pro_month.price = Number(v.proMonth);
  PLANS.pro_year.price = Number(v.proYear);
  EVENT_COMMISSION = Number(v.eventCommission);
  LESSON_COMMISSION = Number(v.lessonCommission);
  PRO_LESSON_DISCOUNT = Number(v.proLessonDiscount);
  CONTRACT_TIERS[0].rate = Number(v.tierBasic);
  CONTRACT_TIERS[1].rate = Number(v.tierStandard);
  CONTRACT_TIERS[2].rate = Number(v.tierPremium);
  FREE_LIMITS.cvAnalyses = Number(v.freeCvAnalyses);
  FREE_LIMITS.teamsCreated = Number(v.freeTeams);
  FREE_LIMITS.aiNotesPerMonth = Number(v.freeAiNotes);
}

export const tierRate = (tier) => CONTRACT_TIERS.find((t) => t.id === tier)?.rate ?? 0.1;

export function split(amount, rate) {
  const fee = Math.round(amount * rate);
  return { gross: amount, fee, net: amount - fee, rate };
}

export const fmtSum = (n) => `${Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ')}`;
