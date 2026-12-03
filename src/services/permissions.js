// Role-based access control. Roles live in the `roles` collection and are editable in the
// admin panel; these are the defaults. Firestore rules (firestore.rules) and Cloud Functions
// (functions/src/admin.js) enforce the same permission names on the server.
export const PERMISSIONS = [
  'dashboard.view',
  'users.view', 'users.create', 'users.edit', 'users.delete',
  'staff.manage', 'roles.manage',
  'orgs.manage', 'contracts.manage',
  'finance.view', 'finance.refund', 'finance.payouts',
  'content.moderate', 'announcements.manage',
  'audit.view', 'settings.manage'
];

export const PERMISSION_GROUPS = {
  dashboard: ['dashboard.view'],
  users: ['users.view', 'users.create', 'users.edit', 'users.delete'],
  staff: ['staff.manage', 'roles.manage'],
  business: ['orgs.manage', 'contracts.manage'],
  finance: ['finance.view', 'finance.refund', 'finance.payouts'],
  content: ['content.moderate', 'announcements.manage'],
  system: ['audit.view', 'settings.manage']
};

export const DEFAULT_ROLES = [
  { id: 'superadmin', system: true, staff: true, permissions: PERMISSIONS },
  { id: 'admin', system: true, staff: true, permissions: PERMISSIONS.filter((p) => p !== 'roles.manage') },
  { id: 'moderator', system: true, staff: true, permissions: ['dashboard.view', 'users.view', 'users.edit', 'content.moderate', 'announcements.manage'] },
  { id: 'finance', system: true, staff: true, permissions: ['dashboard.view', 'finance.view', 'finance.refund', 'finance.payouts', 'contracts.manage', 'orgs.manage'] },
  { id: 'support', system: true, staff: true, permissions: ['dashboard.view', 'users.view', 'users.edit'] },
  { id: 'hr', system: true, staff: false, permissions: [] },      // organisation HR: partner cabinet only
  { id: 'mentor', system: true, staff: false, permissions: [] },
  { id: 'student', system: true, staff: false, permissions: [] }
];

export const isStaffRole = (roleId, roles) => !!(roles.find((r) => r.id === roleId) || DEFAULT_ROLES.find((r) => r.id === roleId))?.staff;
export const permsOf = (roleId, roles) => (roles.find((r) => r.id === roleId) || DEFAULT_ROLES.find((r) => r.id === roleId))?.permissions || [];
export const can = (session, perm, roles) => !!session && (session.role === 'superadmin' || permsOf(session.role, roles).includes(perm));
