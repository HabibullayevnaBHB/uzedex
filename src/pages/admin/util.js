// Shared helpers for admin screens: month buckets, role labels, date helpers.
import { DEFAULT_ROLES } from '../../services/permissions';

export const DAY = 86400000;
const MONTHS = {
  uz: ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'],
  ru: ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
};

// Last n calendar months, oldest first: [{ key: '2026-01', label: 'Yan', start, end }]
export function lastMonths(n, lang) {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (n - 1 - i), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
    return { key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: (MONTHS[lang] || MONTHS.en)[d.getMonth()], start: d.getTime(), end };
  });
}

export const monthKey = (ts) => { const d = new Date(ts); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

export function roleLabel(t, roles, id) {
  const k = `role.${id}`;
  const s = t(k);
  if (s !== k) return s;
  return roles.find((r) => r.id === id)?.label || id;
}

export const isStaff = (roles, id) => !!(roles.find((r) => r.id === id) || DEFAULT_ROLES.find((r) => r.id === id))?.staff;

export const STATUS_COLOR = { active: 'green', approved: 'green', paid: 'green', open: 'gold', pending: 'gold', draft: 'ink', blocked: 'red', rejected: 'red', refunded: 'red', terminated: 'red', expired: 'ink', completed: 'brand', resolved: 'green', dismissed: 'ink' };

export const pct = (r) => `${Math.round((r || 0) * 1000) / 10}%`;
