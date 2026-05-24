/**
 * Seed script: bootstrap RBAC tables with default institution, system roles,
 * permissions, and role-permission mappings.
 *
 * Run with: `npx prisma db seed` (after configuring prisma.config or
 * package.json "prisma.seed" entry).
 */

const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// ─── Permission catalog (mirrors frontend src/lib/rbac/catalog.ts) ───────────

const PERMISSIONS = [
    // Platform
    { key: 'platform:manage_institutions', name: 'Manage Institutions', description: 'Create, edit, deactivate institutions', category: 'Platform' },
    { key: 'platform:manage_all_users',    name: 'Manage All Users',    description: 'Cross-institution user management',     category: 'Platform' },
    { key: 'platform:view_telemetry',      name: 'View Platform Telemetry', description: 'Audit logs and platform health',   category: 'Platform' },
    { key: 'platform:review_org_requests', name: 'Review Org Requests', description: 'Review, approve & reject organization requests', category: 'Platform' },
    { key: 'platform:review_events',       name: 'Review Events',       description: 'Approve, reject or request changes on submitted events', category: 'Platform' },
    { key: 'platform:moderate',            name: 'Moderate Content',    description: 'Review & action flagged content',       category: 'Platform' },
    { key: 'platform:view_analytics',      name: 'View Platform Analytics', description: 'Platform-wide analytics & growth',  category: 'Platform' },
    { key: 'platform:send_broadcasts',     name: 'Send Broadcasts',     description: 'Send platform-wide & targeted notifications', category: 'Platform' },
    { key: 'platform:manage_support',      name: 'Manage Support',      description: 'Handle support tickets',                category: 'Platform' },
    { key: 'platform:view_security',       name: 'View Security Panel', description: 'Abuse, fraud & security signals',       category: 'Platform' },
    { key: 'platform:manage_flags',        name: 'Manage Feature Flags', description: 'Toggle global platform features & settings', category: 'Platform' },
    { key: 'platform:view_audit',          name: 'View Audit Logs',     description: 'Read the platform audit trail',         category: 'Platform' },
    { key: 'platform:view_live',           name: 'View Live Activity',  description: 'Realtime activity & monitoring feeds',  category: 'Platform' },

    // Institution
    { key: 'institution:manage_users',         name: 'Manage Users',         description: 'Add/remove users within institution',  category: 'Institution' },
    { key: 'institution:assign_roles',         name: 'Assign Roles',         description: 'Change a user\'s role within institution', category: 'Institution' },
    { key: 'institution:create_custom_role',   name: 'Create Custom Roles',  description: 'Define new institution-specific roles', category: 'Institution' },
    { key: 'institution:view_analytics',       name: 'View Institution Analytics', description: 'Cross-event metrics for institution', category: 'Institution' },
    { key: 'institution:configure_settings',   name: 'Configure Institution', description: 'Branding, domain, defaults',         category: 'Institution' },

    // Events
    { key: 'event:create',       name: 'Create Events',     description: 'Start a new hackathon/event',      category: 'Events' },
    { key: 'event:edit_own',     name: 'Edit Own Events',   description: 'Edit events you organized',         category: 'Events' },
    { key: 'event:edit_any',     name: 'Edit Any Event',    description: 'Edit any event in institution',     category: 'Events' },
    { key: 'event:publish',      name: 'Publish Events',    description: 'Push DRAFT → PUBLISHED',            category: 'Events' },
    { key: 'event:delete',       name: 'Delete Events',     description: 'Soft-delete events',                category: 'Events' },
    { key: 'event:view_drafts',  name: 'View Drafts',       description: 'See unpublished events',            category: 'Events' },

    // Teams
    { key: 'team:approve_registration', name: 'Approve Registrations', description: 'Approve participant registrations', category: 'Teams' },
    { key: 'team:reject_registration',  name: 'Reject Registrations',  description: 'Reject participant registrations',  category: 'Teams' },
    { key: 'team:manage_waitlist',      name: 'Manage Waitlist',       description: 'Promote/dismiss waitlisted users',  category: 'Teams' },
    { key: 'team:bulk_actions',         name: 'Bulk Team Actions',     description: 'Bulk approve/reject, export CSV',   category: 'Teams' },
    { key: 'team:export_data',          name: 'Export Team Data',      description: 'Download team rosters as CSV',      category: 'Teams' },
    { key: 'team:disband',              name: 'Disband Teams',         description: 'Forcefully dissolve a team',        category: 'Teams' },

    // Submissions
    { key: 'submission:lock',     name: 'Lock Submissions',     description: 'Prevent further edits',   category: 'Submissions' },
    { key: 'submission:unlock',   name: 'Unlock Submissions',   description: 'Re-open locked submissions', category: 'Submissions' },
    { key: 'submission:edit_any', name: 'Edit Any Submission', description: 'Modify any team submission', category: 'Submissions' },

    // Judging
    { key: 'judge:self_assign',     name: 'Self-assign as Judge', description: 'Pick events to judge',         category: 'Judging' },
    { key: 'judge:assign_others',   name: 'Assign Other Judges',  description: 'Invite/remove judges per event', category: 'Judging' },
    { key: 'judge:evaluate',        name: 'Score Submissions',    description: 'Submit scores and feedback',    category: 'Judging' },
    { key: 'judge:view_all_scores', name: 'View All Scores',      description: 'See other judges\' scores',      category: 'Judging' },
    { key: 'judge:override_score',  name: 'Override Score',       description: 'Edit another judge\'s score',    category: 'Judging' },

    // Challenges
    { key: 'challenge:create',       name: 'Create Challenges', description: 'Author CTF/sprint challenges', category: 'Challenges' },
    { key: 'challenge:edit',         name: 'Edit Challenges',   description: 'Modify existing challenges',    category: 'Challenges' },
    { key: 'challenge:release',      name: 'Release Challenges', description: 'Make a challenge live',         category: 'Challenges' },
    { key: 'challenge:reveal_flag',  name: 'Reveal Flag',       description: 'See challenge flag in plaintext', category: 'Challenges' },

    // Announcements
    { key: 'announcement:create',                 name: 'Create Announcements',     description: 'Post announcements within event',     category: 'Announcements' },
    { key: 'announcement:broadcast_institution',  name: 'Broadcast to Institution', description: 'Send to all users in institution',   category: 'Announcements' },
    { key: 'notification:send_targeted',          name: 'Send Targeted Notifications', description: 'Send to specific user segments',  category: 'Announcements' },

    // Reports
    { key: 'report:view_event',       name: 'View Event Reports',       description: 'Per-event analytics',     category: 'Reports' },
    { key: 'report:view_institution', name: 'View Institution Reports', description: 'Cross-event analytics',   category: 'Reports' },
    { key: 'report:export',           name: 'Export Reports',           description: 'Download as CSV/PDF',     category: 'Reports' },

    // Mentor
    { key: 'mentor:assign_to_team',   name: 'Assign Mentors',         description: 'Match mentors to teams',    category: 'Mentor' },
    { key: 'mentor:request_session',  name: 'Request Mentor Session', description: 'Teams request mentor time', category: 'Mentor' },

    // Self
    { key: 'profile:edit_self', name: 'Edit Own Profile', description: 'Edit own profile info', category: 'Self' },
    { key: 'team:create',       name: 'Create Team',      description: 'Start a new team',      category: 'Self' },
    { key: 'team:join',         name: 'Join Team',        description: 'Accept invites / join',  category: 'Self' },
    { key: 'event:register',    name: 'Register for Events', description: 'Sign up to participate', category: 'Self' },
];

const SYSTEM_ROLES = [
    { key: 'SUPER_ADMIN',       name: 'Platform Admin', description: 'Operates HackFlow platform',     scope: 'PLATFORM', priority: 100 },
    { key: 'PLATFORM_MODERATOR', name: 'Platform Moderator', description: 'Moderates content, monitors live activity', scope: 'PLATFORM', priority: 95 },
    { key: 'EVENT_REVIEWER',    name: 'Event Reviewer', description: 'Reviews & approves submitted events and orgs', scope: 'PLATFORM', priority: 94 },
    { key: 'SUPPORT_AGENT',     name: 'Support Agent',  description: 'Handles support tickets',         scope: 'PLATFORM', priority: 93 },
    { key: 'SECURITY_ANALYST',  name: 'Security Analyst', description: 'Monitors abuse, fraud & security', scope: 'PLATFORM', priority: 92 },
    { key: 'INSTITUTION_HOD',   name: 'HOD',            description: 'Head of institution',             scope: 'ORG', priority: 90 },
    { key: 'COORDINATOR',       name: 'Coordinator',    description: 'Runs events under HOD',           scope: 'ORG', priority: 80 },
    { key: 'STAFF',             name: 'Staff',          description: 'Day-to-day operations',           scope: 'ORG', priority: 70 },
    { key: 'FACULTY_JUDGE',     name: 'Judge',          description: 'Scores submissions',              scope: 'EVENT', priority: 60 },
    { key: 'MENTOR',            name: 'Mentor',         description: 'Provides guidance to teams',      scope: 'EVENT', priority: 50 },
    { key: 'PARTICIPANT',       name: 'Participant',    description: 'Student / attendee',              scope: 'ORG', priority: 40 },
    { key: 'SPONSOR',           name: 'Sponsor',        description: 'View-only event analytics',       scope: 'EVENT', priority: 30 },
];

const ALL_KEYS = PERMISSIONS.map((p) => p.key);

function expand(patterns) {
    const out = new Set();
    for (const p of patterns) {
        if (p === '*') ALL_KEYS.forEach((k) => out.add(k));
        else if (p.endsWith(':*')) {
            const prefix = p.slice(0, -1);
            ALL_KEYS.filter((k) => k.startsWith(prefix)).forEach((k) => out.add(k));
        } else out.add(p);
    }
    return Array.from(out);
}

const ROLE_PERMISSIONS = {
    SUPER_ADMIN: expand(['*']),
    PLATFORM_MODERATOR: expand(['platform:moderate', 'platform:view_live', 'platform:view_audit', 'platform:view_analytics', 'profile:edit_self']),
    EVENT_REVIEWER: expand(['platform:review_events', 'platform:review_org_requests', 'platform:view_live', 'profile:edit_self']),
    SUPPORT_AGENT: expand(['platform:manage_support', 'platform:view_live', 'profile:edit_self']),
    SECURITY_ANALYST: expand(['platform:view_security', 'platform:moderate', 'platform:view_audit', 'platform:view_live', 'profile:edit_self']),
    INSTITUTION_HOD: expand([
        'institution:*', 'event:*', 'team:*', 'judge:*', 'challenge:*',
        'announcement:*', 'report:*', 'mentor:*', 'submission:*', 'notification:*',
        'profile:edit_self',
    ]),
    COORDINATOR: expand([
        'event:create', 'event:edit_own', 'event:publish', 'event:view_drafts',
        'team:*', 'submission:lock', 'submission:unlock', 'announcement:create',
        'judge:assign_others', 'mentor:assign_to_team', 'report:view_event',
        'challenge:create', 'challenge:edit', 'challenge:release', 'profile:edit_self',
    ]),
    STAFF: expand([
        'team:approve_registration', 'team:reject_registration', 'team:manage_waitlist',
        'team:bulk_actions', 'team:export_data', 'announcement:create',
        'report:view_event', 'profile:edit_self',
    ]),
    FACULTY_JUDGE: expand(['judge:self_assign', 'judge:evaluate', 'judge:view_all_scores', 'profile:edit_self']),
    MENTOR: expand(['mentor:request_session', 'profile:edit_self']),
    PARTICIPANT: expand(['team:create', 'team:join', 'event:register', 'profile:edit_self']),
    SPONSOR: expand(['report:view_event', 'profile:edit_self']),
};

const LEGACY_ROLE_MAP = {
    ADMIN: 'INSTITUTION_HOD',
    ORGANIZER: 'COORDINATOR',
    JUDGE: 'FACULTY_JUDGE',
    PARTICIPANT: 'PARTICIPANT',
};

// ─── Event engine seed (mirror of frontend event-engine/registry.ts) ───
const EVENT_MODULES_SEED = [
    { key: 'basics',             name: 'Basic Info',      description: 'Title, description, theme, branding',     category: 'core' },
    { key: 'schedule',           name: 'Dates & Schedule', description: 'Start/end, deadlines, agenda',           category: 'core' },
    { key: 'registration',       name: 'Registration',    description: 'Sign-up, approval, capacity',            category: 'participation' },
    { key: 'team_management',    name: 'Team Settings',   description: 'Team sizes, solo, formation',            category: 'participation' },
    { key: 'project_submission', name: 'Submission',      description: 'Project submission with links & files',  category: 'participation' },
    { key: 'judging',            name: 'Judging Rubric',  description: 'Criteria, weights, scoring',             category: 'evaluation' },
    { key: 'challenge_engine',   name: 'Challenges',      description: 'Challenge bank with categories & points', category: 'evaluation' },
    { key: 'flag_submission',    name: 'Flag Submission', description: 'Server-validated flag capture',          category: 'evaluation' },
    { key: 'scoreboard',         name: 'Scoreboard',      description: 'Ranked standings',                       category: 'evaluation' },
    { key: 'quiz_engine',        name: 'Question Bank',   description: 'Quiz questions & timer',                 category: 'evaluation' },
    { key: 'dataset_upload',     name: 'Dataset',         description: 'Datasets for AI/ML competitions',        category: 'evaluation' },
    { key: 'live_ranking',       name: 'Live Ranking',    description: 'Real-time leaderboard updates',          category: 'engagement' },
    { key: 'mentor_sessions',    name: 'Mentors',         description: 'Mentor pool & session requests',         category: 'engagement' },
    { key: 'sponsors',           name: 'Sponsors',        description: 'Sponsor tiers & logos',                  category: 'engagement' },
    { key: 'announcements',      name: 'Announcements',   description: 'Broadcast updates',                      category: 'engagement' },
    { key: 'certificates',       name: 'Certificates',    description: 'Participation certificates',             category: 'engagement' },
    { key: 'prizes',             name: 'Prizes & Awards', description: 'Prize tiers & award categories',         category: 'engagement' },
    { key: 'publish',            name: 'Publish',         description: 'Visibility, slug, launch',               category: 'publish' },
];

const EVENT_TYPES_SEED = [
    { key: 'STANDARD_HACKATHON', name: 'Hackathon',           icon: 'Trophy',      accent: 'emerald', order: 0, description: 'Teams build projects, judges score with a rubric.',
      modules: ['basics', 'schedule', 'registration', 'team_management', 'project_submission', 'judging', 'prizes', 'sponsors', 'announcements', 'certificates', 'publish'] },
    { key: 'CTF',                name: 'Capture The Flag',    icon: 'Shield',      accent: 'red',     order: 1, description: 'Solve security challenges, submit flags for points.',
      modules: ['basics', 'schedule', 'registration', 'team_management', 'challenge_engine', 'flag_submission', 'scoreboard', 'live_ranking', 'announcements', 'prizes', 'publish'] },
    { key: 'QUIZ',               name: 'Quiz Competition',    icon: 'ListChecks',  accent: 'blue',    order: 2, description: 'Timed question rounds with live ranking.',
      modules: ['basics', 'schedule', 'registration', 'quiz_engine', 'scoreboard', 'live_ranking', 'prizes', 'publish'] },
    { key: 'SECURE_CODING',      name: 'Secure Coding',       icon: 'ShieldCheck', accent: 'cyan',    order: 3, description: 'Find & fix vulnerabilities, scored via challenges.',
      modules: ['basics', 'schedule', 'registration', 'challenge_engine', 'flag_submission', 'scoreboard', 'judging', 'prizes', 'publish'] },
    { key: 'AI_COMPETITION',     name: 'AI / ML Competition', icon: 'Sparkles',    accent: 'blue',    order: 4, description: 'Train models on a dataset, ranked by metric.',
      modules: ['basics', 'schedule', 'registration', 'team_management', 'dataset_upload', 'project_submission', 'live_ranking', 'scoreboard', 'prizes', 'publish'] },
    { key: 'GAME_JAM',           name: 'Game Jam',            icon: 'Gamepad2',    accent: 'purple',  order: 5, description: 'Build a game in a fixed time window.',
      modules: ['basics', 'schedule', 'registration', 'team_management', 'project_submission', 'judging', 'prizes', 'sponsors', 'publish'] },
    { key: 'PITCH_EVENT',        name: 'Pitch Event',         icon: 'Mic',         accent: 'pink',    order: 6, description: 'Idea / business pitch, no code required.',
      modules: ['basics', 'schedule', 'registration', 'project_submission', 'judging', 'prizes', 'sponsors', 'publish'] },
    { key: 'TECHNICAL_FEST',     name: 'Technical Fest',      icon: 'CalendarDays', accent: 'amber',  order: 7, description: 'Multi-track technical festival.',
      modules: ['basics', 'schedule', 'registration', 'team_management', 'project_submission', 'judging', 'sponsors', 'announcements', 'certificates', 'prizes', 'publish'] },
];

async function main() {
    console.log('Seeding RBAC...');

    // 1. Default institution
    const institution = await prisma.institution.upsert({
        where: { slug: 'default' },
        update: {},
        create: {
            id: 'inst-default',
            name: 'Default College',
            slug: 'default',
            type: 'COLLEGE',
            domain: '@hackflow.com',
        },
    });
    console.log(`  ✓ Institution: ${institution.name}`);

    // 2. Permissions (idempotent upsert by key)
    for (const p of PERMISSIONS) {
        await prisma.permission.upsert({
            where: { key: p.key },
            update: { name: p.name, description: p.description, category: p.category },
            create: p,
        });
    }
    console.log(`  ✓ Permissions: ${PERMISSIONS.length}`);

    // 3. System roles (institutionId = null = system-wide)
    const roleByKey = {};
    for (const r of SYSTEM_ROLES) {
        const role = await prisma.userRole.upsert({
            where: { institutionId_key: { institutionId: null, key: r.key } },
            update: { name: r.name, description: r.description, priority: r.priority, scope: r.scope },
            create: { ...r, isSystem: true, institutionId: null },
        });
        roleByKey[r.key] = role;
    }
    console.log(`  ✓ System roles: ${SYSTEM_ROLES.length}`);

    // 4. RolePermission mappings
    const permByKey = Object.fromEntries(
        (await prisma.permission.findMany()).map((p) => [p.key, p]),
    );
    for (const [roleKey, permKeys] of Object.entries(ROLE_PERMISSIONS)) {
        const role = roleByKey[roleKey];
        if (!role) continue;
        // Wipe and re-create so the seed stays authoritative on re-run
        await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
        const rows = permKeys
            .map((key) => permByKey[key])
            .filter(Boolean)
            .map((perm) => ({ roleId: role.id, permissionId: perm.id }));
        if (rows.length) {
            await prisma.rolePermission.createMany({ data: rows, skipDuplicates: true });
        }
        console.log(`  ✓ Role ${roleKey}: ${rows.length} permissions`);
    }

    // 5. Migrate existing users — link legacy `role` enum to new roleId + institutionId
    const usersWithoutRole = await prisma.user.findMany({
        where: { roleId: null },
        select: { id: true, role: true },
    });
    for (const u of usersWithoutRole) {
        const newRoleKey = LEGACY_ROLE_MAP[u.role] ?? 'PARTICIPANT';
        const role = roleByKey[newRoleKey];
        if (!role) continue;
        await prisma.user.update({
            where: { id: u.id },
            data: { roleId: role.id, institutionId: institution.id },
        });
    }
    console.log(`  ✓ Migrated ${usersWithoutRole.length} users to new RBAC fields`);

    // 6. Event engine — types + modules + type→module mapping
    //    Mirrors frontend/src/lib/event-engine/registry.ts (keep in sync).
    for (const m of EVENT_MODULES_SEED) {
        await prisma.eventModuleDef.upsert({
            where: { key: m.key },
            update: { name: m.name, description: m.description, category: m.category },
            create: m,
        });
    }
    const moduleByKey = Object.fromEntries(
        (await prisma.eventModuleDef.findMany()).map((m) => [m.key, m]),
    );
    for (const t of EVENT_TYPES_SEED) {
        const typeRow = await prisma.eventTypeDef.upsert({
            where: { key: t.key },
            update: { name: t.name, icon: t.icon, description: t.description, accent: t.accent, order: t.order },
            create: { key: t.key, name: t.name, icon: t.icon, description: t.description, accent: t.accent, order: t.order },
        });
        await prisma.eventTypeModule.deleteMany({ where: { eventTypeId: typeRow.id } });
        const rows = t.modules
            .map((key, idx) => ({ key, idx }))
            .filter(({ key }) => moduleByKey[key])
            .map(({ key, idx }) => ({ eventTypeId: typeRow.id, moduleId: moduleByKey[key].id, order: idx }));
        if (rows.length) await prisma.eventTypeModule.createMany({ data: rows, skipDuplicates: true });
    }
    console.log(`  ✓ Event engine: ${EVENT_TYPES_SEED.length} types, ${EVENT_MODULES_SEED.length} modules`);

    console.log('Done.');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
