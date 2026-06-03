/**
 * RBAC permission catalog and role mappings.
 *
 * This is the single source of truth for what permissions exist in the system
 * and which permissions each system role gets by default. The backend seed
 * file imports this same catalog so the DB stays in sync.
 *
 * To add a new permission: append to PERMISSIONS, then add it to the
 * appropriate role(s) in ROLE_PERMISSIONS. No code changes elsewhere needed.
 */

export interface PermissionDef {
  key: string;
  name: string;
  description: string;
  category: PermissionCategory;
}

export type PermissionCategory =
  | 'Platform'
  | 'Institution'
  | 'Events'
  | 'Teams'
  | 'Submissions'
  | 'Judging'
  | 'Challenges'
  | 'Announcements'
  | 'Reports'
  | 'Mentor'
  | 'Self';

export const PERMISSIONS: PermissionDef[] = [
  // Platform — SUPER_ADMIN only
  { key: 'platform:manage_institutions', name: 'Manage Institutions', description: 'Create, edit, deactivate institutions', category: 'Platform' },
  { key: 'platform:manage_all_users', name: 'Manage All Users', description: 'Cross-institution user management', category: 'Platform' },
  { key: 'platform:view_telemetry', name: 'View Platform Telemetry', description: 'Audit logs and platform health', category: 'Platform' },
  { key: 'platform:review_org_requests', name: 'Review Org Requests', description: 'Review, approve & reject organization requests', category: 'Platform' },
  { key: 'platform:review_events', name: 'Review Events', description: 'Approve, reject or request changes on submitted events', category: 'Platform' },
  { key: 'platform:moderate', name: 'Moderate Content', description: 'Review & action flagged content', category: 'Platform' },
  { key: 'platform:view_analytics', name: 'View Platform Analytics', description: 'Platform-wide analytics & growth', category: 'Platform' },
  { key: 'platform:send_broadcasts', name: 'Send Broadcasts', description: 'Send platform-wide & targeted notifications', category: 'Platform' },
  { key: 'platform:manage_support', name: 'Manage Support', description: 'Handle support tickets', category: 'Platform' },
  { key: 'platform:view_security', name: 'View Security Panel', description: 'Abuse, fraud & security signals', category: 'Platform' },
  { key: 'platform:manage_flags', name: 'Manage Feature Flags', description: 'Toggle global platform features & settings', category: 'Platform' },
  { key: 'platform:view_audit', name: 'View Audit Logs', description: 'Read the platform audit trail', category: 'Platform' },
  { key: 'platform:view_live', name: 'View Live Activity', description: 'Realtime activity & monitoring feeds', category: 'Platform' },
  { key: 'platform:manage_question_bank', name: 'Manage Question Bank', description: 'Curate the central challenge bank — domains, subdomains, challenges', category: 'Platform' },

  // Institution — HOD-level
  { key: 'institution:manage_users', name: 'Manage Users', description: 'Add/remove users within institution', category: 'Institution' },
  { key: 'institution:assign_roles', name: 'Assign Roles', description: 'Change a user\'s role within institution', category: 'Institution' },
  { key: 'institution:create_custom_role', name: 'Create Custom Roles', description: 'Define new institution-specific roles', category: 'Institution' },
  { key: 'institution:view_analytics', name: 'View Institution Analytics', description: 'Cross-event metrics for institution', category: 'Institution' },
  { key: 'institution:configure_settings', name: 'Configure Institution', description: 'Branding, domain, defaults', category: 'Institution' },

  // Events
  { key: 'event:create', name: 'Create Events', description: 'Start a new hackathon/event', category: 'Events' },
  { key: 'event:edit_own', name: 'Edit Own Events', description: 'Edit events you organized', category: 'Events' },
  { key: 'event:edit_any', name: 'Edit Any Event', description: 'Edit any event in institution', category: 'Events' },
  { key: 'event:publish', name: 'Publish Events', description: 'Push DRAFT → PUBLISHED (triggers fanout)', category: 'Events' },
  { key: 'event:delete', name: 'Delete Events', description: 'Soft-delete events', category: 'Events' },
  { key: 'event:view_drafts', name: 'View Drafts', description: 'See unpublished events in institution', category: 'Events' },

  // Teams
  { key: 'team:approve_registration', name: 'Approve Registrations', description: 'Approve participant registrations', category: 'Teams' },
  { key: 'team:reject_registration', name: 'Reject Registrations', description: 'Reject participant registrations', category: 'Teams' },
  { key: 'team:manage_waitlist', name: 'Manage Waitlist', description: 'Promote/dismiss waitlisted users', category: 'Teams' },
  { key: 'team:bulk_actions', name: 'Bulk Team Actions', description: 'Approve/reject in bulk, export CSV', category: 'Teams' },
  { key: 'team:export_data', name: 'Export Team Data', description: 'Download team rosters as CSV', category: 'Teams' },
  { key: 'team:disband', name: 'Disband Teams', description: 'Forcefully dissolve a team', category: 'Teams' },

  // Submissions
  { key: 'submission:lock', name: 'Lock Submissions', description: 'Prevent further edits', category: 'Submissions' },
  { key: 'submission:unlock', name: 'Unlock Submissions', description: 'Re-open locked submissions', category: 'Submissions' },
  { key: 'submission:edit_any', name: 'Edit Any Submission', description: 'Modify any team submission', category: 'Submissions' },

  // Judging
  { key: 'judge:self_assign', name: 'Self-assign as Judge', description: 'Pick events to judge', category: 'Judging' },
  { key: 'judge:assign_others', name: 'Assign Other Judges', description: 'Invite/remove judges per event', category: 'Judging' },
  { key: 'judge:evaluate', name: 'Score Submissions', description: 'Submit scores and feedback', category: 'Judging' },
  { key: 'judge:view_all_scores', name: 'View All Scores', description: 'See other judges\' scores', category: 'Judging' },
  { key: 'judge:override_score', name: 'Override Score', description: 'Edit another judge\'s score', category: 'Judging' },

  // Challenges (CTF/Bug Bounty/Code Sprint)
  { key: 'challenge:create', name: 'Create Challenges', description: 'Author CTF/sprint challenges', category: 'Challenges' },
  { key: 'challenge:edit', name: 'Edit Challenges', description: 'Modify existing challenges', category: 'Challenges' },
  { key: 'challenge:release', name: 'Release Challenges', description: 'Make a challenge live', category: 'Challenges' },
  { key: 'challenge:reveal_flag', name: 'Reveal Flag', description: 'See challenge flag in plaintext', category: 'Challenges' },

  // Announcements & Notifications
  { key: 'announcement:create', name: 'Create Announcements', description: 'Post announcements within event', category: 'Announcements' },
  { key: 'announcement:broadcast_institution', name: 'Broadcast to Institution', description: 'Send to all users in institution', category: 'Announcements' },
  { key: 'notification:send_targeted', name: 'Send Targeted Notifications', description: 'Send to specific user segments', category: 'Announcements' },

  // Reports
  { key: 'report:view_event', name: 'View Event Reports', description: 'Per-event analytics', category: 'Reports' },
  { key: 'report:view_institution', name: 'View Institution Reports', description: 'Cross-event analytics', category: 'Reports' },
  { key: 'report:export', name: 'Export Reports', description: 'Download as CSV/PDF', category: 'Reports' },

  // Mentor
  { key: 'mentor:assign_to_team', name: 'Assign Mentors', description: 'Match mentors to teams', category: 'Mentor' },
  { key: 'mentor:request_session', name: 'Request Mentor Session', description: 'Teams request mentor time', category: 'Mentor' },

  // Self — every authenticated user
  { key: 'profile:edit_self', name: 'Edit Own Profile', description: 'Edit own profile info', category: 'Self' },
  { key: 'team:create', name: 'Create Team', description: 'Start a new team', category: 'Self' },
  { key: 'team:join', name: 'Join Team', description: 'Accept team invites / request to join', category: 'Self' },
  { key: 'event:register', name: 'Register for Events', description: 'Sign up to participate', category: 'Self' },
];

export const ALL_PERMISSION_KEYS = PERMISSIONS.map((p) => p.key);

/**
 * System roles (institutionId = null). Custom roles created by HODs are stored
 * separately and reference their institution.
 */
/**
 * `scope` is the structural tier a role operates in (PLATFORM / ORG / EVENT);
 * `level` is the authority ordinal within that scope (higher = more authority).
 * Use these for semantic decisions — never compare raw `priority` numbers.
 * `priority` is retained only as a global sort key (= scope base + level).
 */
export type RoleScope = 'PLATFORM' | 'ORG' | 'EVENT';

export const SYSTEM_ROLES = [
  { key: 'SUPER_ADMIN', name: 'Platform Admin', description: 'Operates HackFlow platform, manages institutions', scope: 'PLATFORM', level: 100, priority: 100 },
  // Internal platform team roles (institutionId = null, platform tier)
  { key: 'PLATFORM_MODERATOR', name: 'Super Admin', description: 'Moderates content, monitors live activity', scope: 'PLATFORM', level: 60, priority: 95 },
  { key: 'EVENT_REVIEWER', name: 'Event Reviewer', description: 'Reviews & approves submitted events and orgs', scope: 'PLATFORM', level: 55, priority: 94 },
  { key: 'SUPPORT_AGENT', name: 'Support Agent', description: 'Handles support tickets across organizations', scope: 'PLATFORM', level: 50, priority: 93 },
  { key: 'SECURITY_ANALYST', name: 'Security Analyst', description: 'Monitors abuse, fraud & security signals', scope: 'PLATFORM', level: 50, priority: 92 },
  { key: 'INSTITUTION_HOD', name: 'HOD', description: 'Head of an institution; full control within their college', scope: 'ORG', level: 90, priority: 90 },
  { key: 'COORDINATOR', name: 'Coordinator', description: 'Department coordinator running events under HOD', scope: 'ORG', level: 70, priority: 80 },
  { key: 'STAFF', name: 'Staff', description: 'Day-to-day operations: approve registrations, manage teams', scope: 'ORG', level: 50, priority: 70 },
  { key: 'FACULTY_JUDGE', name: 'Judge', description: 'Scores submissions and provides feedback', scope: 'EVENT', level: 40, priority: 60 },
  { key: 'MENTOR', name: 'Mentor', description: 'Provides guidance to teams', scope: 'EVENT', level: 30, priority: 50 },
  { key: 'PARTICIPANT', name: 'Participant', description: 'Student / attendee', scope: 'ORG', level: 10, priority: 40 },
  { key: 'SPONSOR', name: 'Sponsor', description: 'View-only access for event sponsors', scope: 'EVENT', level: 10, priority: 30 },
] as const;

export type SystemRoleKey = (typeof SYSTEM_ROLES)[number]['key'];

/** Scope of a role key (defaults to ORG for unknown custom roles). */
export function roleScope(key: string): RoleScope {
  return (SYSTEM_ROLES.find((r) => r.key === key)?.scope as RoleScope) ?? 'ORG';
}

/** The single org-administrator role (full control within an institution). */
export function isOrgAdminRole(key: string): boolean {
  return key === 'INSTITUTION_HOD';
}

/** Any platform-tier role (HackFlow internal team). */
export function isPlatformRole(key: string): boolean {
  return roleScope(key) === 'PLATFORM';
}

/**
 * Expand a permission pattern. Supports wildcards: "event:*" → every key starting with "event:"
 * Plain keys pass through unchanged.
 */
function expand(patterns: string[]): string[] {
  const out = new Set<string>();
  for (const p of patterns) {
    if (p.endsWith(':*')) {
      const prefix = p.slice(0, -1); // "event:"
      ALL_PERMISSION_KEYS.filter((k) => k.startsWith(prefix)).forEach((k) => out.add(k));
    } else if (p === '*') {
      ALL_PERMISSION_KEYS.forEach((k) => out.add(k));
    } else {
      out.add(p);
    }
  }
  return Array.from(out);
}

/**
 * Default permission grant per system role. The HOD can later toggle these
 * per-institution via the /admin/roles UI.
 */
export const ROLE_PERMISSIONS: Record<SystemRoleKey, string[]> = {
  SUPER_ADMIN: expand(['*']),
  PLATFORM_MODERATOR: expand(['platform:moderate', 'platform:view_live', 'platform:view_audit', 'platform:view_analytics', 'profile:edit_self']),
  EVENT_REVIEWER: expand(['platform:review_events', 'platform:review_org_requests', 'platform:view_live', 'profile:edit_self']),
  SUPPORT_AGENT: expand(['platform:manage_support', 'platform:view_live', 'profile:edit_self']),
  SECURITY_ANALYST: expand(['platform:view_security', 'platform:moderate', 'platform:view_audit', 'platform:view_live', 'profile:edit_self']),
  INSTITUTION_HOD: expand([
    // NOTE: 'institution:create_custom_role' is intentionally OMITTED — orgs can
    // assign roles to users but cannot define new role types. Platform team owns
    // the role catalog. (Stage 6 of the plan.)
    'institution:manage_users',
    'institution:assign_roles',
    'institution:view_analytics',
    'institution:configure_settings',
    'event:*',
    'team:*',
    'judge:*',
    'challenge:*',
    'announcement:*',
    'report:*',
    'mentor:*',
    'submission:*',
    'notification:*',
    'profile:edit_self',
  ]),
  COORDINATOR: expand([
    'event:create',
    'event:edit_own',
    'event:publish',
    'event:view_drafts',
    'team:*',
    'submission:lock',
    'submission:unlock',
    'announcement:create',
    'judge:assign_others',
    'mentor:assign_to_team',
    'report:view_event',
    'challenge:create',
    'challenge:edit',
    'challenge:release',
    'profile:edit_self',
  ]),
  STAFF: expand([
    'team:approve_registration',
    'team:reject_registration',
    'team:manage_waitlist',
    'team:bulk_actions',
    'team:export_data',
    'announcement:create',
    'report:view_event',
    'profile:edit_self',
  ]),
  FACULTY_JUDGE: expand([
    'judge:self_assign',
    'judge:evaluate',
    'judge:view_all_scores',
    'profile:edit_self',
  ]),
  MENTOR: expand([
    'mentor:request_session',
    'profile:edit_self',
  ]),
  PARTICIPANT: expand([
    'team:create',
    'team:join',
    'event:register',
    'profile:edit_self',
  ]),
  SPONSOR: expand([
    'report:view_event',
    'profile:edit_self',
  ]),
};

/**
 * Map the legacy `Role` enum on existing User records to the new system role keys.
 * Used during the migration window so old code paths keep working.
 */
export const LEGACY_ROLE_MAP: Record<string, SystemRoleKey> = {
  ADMIN: 'INSTITUTION_HOD',
  ORGANIZER: 'COORDINATOR',
  JUDGE: 'FACULTY_JUDGE',
  PARTICIPANT: 'PARTICIPANT',
};

/**
 * Lookup helper used by both frontend mock auth and backend seed.
 */
export function getPermissionsForLegacyRole(role: string): string[] {
  const systemRoleKey = LEGACY_ROLE_MAP[role] ?? 'PARTICIPANT';
  return ROLE_PERMISSIONS[systemRoleKey];
}
