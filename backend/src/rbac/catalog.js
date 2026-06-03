/**
 * RBAC catalog — backend port of frontend/src/lib/rbac/catalog.ts.
 * Single source of truth for permissions, system roles, and default grants.
 */

const PERMISSION_KEYS = [
  'platform:manage_institutions', 'platform:manage_all_users', 'platform:view_telemetry',
  'platform:review_org_requests', 'platform:review_events', 'platform:moderate',
  'platform:view_analytics', 'platform:send_broadcasts', 'platform:manage_support',
  'platform:view_security', 'platform:manage_flags', 'platform:view_audit', 'platform:view_live',
  'platform:manage_question_bank',
  'institution:manage_users', 'institution:assign_roles', 'institution:create_custom_role',
  'institution:view_analytics', 'institution:configure_settings',
  'event:create', 'event:edit_own', 'event:edit_any', 'event:publish', 'event:delete', 'event:view_drafts',
  'team:approve_registration', 'team:reject_registration', 'team:manage_waitlist',
  'team:bulk_actions', 'team:export_data', 'team:disband',
  'submission:lock', 'submission:unlock', 'submission:edit_any',
  'judge:self_assign', 'judge:assign_others', 'judge:evaluate', 'judge:view_all_scores', 'judge:override_score',
  'challenge:create', 'challenge:edit', 'challenge:release', 'challenge:reveal_flag',
  'announcement:create', 'announcement:broadcast_institution', 'notification:send_targeted',
  'report:view_event', 'report:view_institution', 'report:export',
  'mentor:assign_to_team', 'mentor:request_session',
  'profile:edit_self', 'team:create', 'team:join', 'event:register',
];

const SYSTEM_ROLES = [
  { key: 'SUPER_ADMIN', name: 'Platform Admin', description: 'Operates HackFlow platform, manages institutions', scope: 'PLATFORM', priority: 100 },
  { key: 'PLATFORM_MODERATOR', name: 'Super Admin', description: 'Moderates content, monitors live activity', scope: 'PLATFORM', priority: 95 },
  { key: 'EVENT_REVIEWER', name: 'Event Reviewer', description: 'Reviews & approves submitted events and orgs', scope: 'PLATFORM', priority: 94 },
  { key: 'SUPPORT_AGENT', name: 'Support Agent', description: 'Handles support tickets across organizations', scope: 'PLATFORM', priority: 93 },
  { key: 'SECURITY_ANALYST', name: 'Security Analyst', description: 'Monitors abuse, fraud & security signals', scope: 'PLATFORM', priority: 92 },
  { key: 'INSTITUTION_HOD', name: 'HOD', description: 'Head of an institution; full control within their college', scope: 'ORG', priority: 90 },
  { key: 'COORDINATOR', name: 'Coordinator', description: 'Department coordinator running events under HOD', scope: 'ORG', priority: 80 },
  { key: 'STAFF', name: 'Staff', description: 'Day-to-day operations: approve registrations, manage teams', scope: 'ORG', priority: 70 },
  { key: 'FACULTY_JUDGE', name: 'Judge', description: 'Scores submissions and provides feedback', scope: 'EVENT', priority: 60 },
  { key: 'MENTOR', name: 'Mentor', description: 'Provides guidance to teams', scope: 'EVENT', priority: 50 },
  { key: 'PARTICIPANT', name: 'Participant', description: 'Student / attendee', scope: 'ORG', priority: 40 },
  { key: 'SPONSOR', name: 'Sponsor', description: 'View-only access for event sponsors', scope: 'EVENT', priority: 30 },
];

function expand(patterns) {
  const out = new Set();
  for (const p of patterns) {
    if (p === '*') PERMISSION_KEYS.forEach((k) => out.add(k));
    else if (p.endsWith(':*')) PERMISSION_KEYS.filter((k) => k.startsWith(p.slice(0, -1))).forEach((k) => out.add(k));
    else out.add(p);
  }
  return Array.from(out);
}

const ROLE_PERMISSIONS = {
  SUPER_ADMIN: expand(['*']),
  PLATFORM_MODERATOR: expand(['platform:moderate', 'platform:view_live', 'platform:view_audit', 'platform:view_analytics', 'profile:edit_self']),
  EVENT_REVIEWER: expand(['platform:review_events', 'platform:review_org_requests', 'platform:view_live', 'profile:edit_self']),
  SUPPORT_AGENT: expand(['platform:manage_support', 'platform:view_live', 'profile:edit_self']),
  SECURITY_ANALYST: expand(['platform:view_security', 'platform:moderate', 'platform:view_audit', 'platform:view_live', 'profile:edit_self']),
  // NOTE: 'institution:create_custom_role' is intentionally OMITTED — orgs can
  // assign roles to users but cannot define new role types. Platform team owns
  // the role catalog. (Stage 6 of the user's plan.)
  INSTITUTION_HOD: expand(['institution:manage_users', 'institution:assign_roles', 'institution:view_analytics', 'institution:configure_settings', 'event:*', 'team:*', 'judge:*', 'challenge:*', 'announcement:*', 'report:*', 'mentor:*', 'submission:*', 'notification:*', 'profile:edit_self']),
  COORDINATOR: expand(['event:create', 'event:edit_own', 'event:publish', 'event:view_drafts', 'team:*', 'submission:lock', 'submission:unlock', 'announcement:create', 'judge:assign_others', 'mentor:assign_to_team', 'report:view_event', 'challenge:create', 'challenge:edit', 'challenge:release', 'profile:edit_self']),
  STAFF: expand(['team:approve_registration', 'team:reject_registration', 'team:manage_waitlist', 'team:bulk_actions', 'team:export_data', 'announcement:create', 'report:view_event', 'profile:edit_self']),
  FACULTY_JUDGE: expand(['judge:self_assign', 'judge:evaluate', 'judge:view_all_scores', 'profile:edit_self']),
  MENTOR: expand(['mentor:request_session', 'profile:edit_self']),
  PARTICIPANT: expand(['team:create', 'team:join', 'event:register', 'profile:edit_self']),
  SPONSOR: expand(['report:view_event', 'profile:edit_self']),
};

const LEGACY_ROLE_MAP = { ADMIN: 'INSTITUTION_HOD', ORGANIZER: 'COORDINATOR', JUDGE: 'FACULTY_JUDGE', PARTICIPANT: 'PARTICIPANT' };

function getPermissionsForLegacyRole(role) {
  return ROLE_PERMISSIONS[LEGACY_ROLE_MAP[role] || 'PARTICIPANT'] || [];
}
function roleScope(key) {
  return (SYSTEM_ROLES.find((r) => r.key === key) || {}).scope || 'ORG';
}

module.exports = { PERMISSION_KEYS, SYSTEM_ROLES, ROLE_PERMISSIONS, LEGACY_ROLE_MAP, getPermissionsForLegacyRole, roleScope, expand };
