/**
 * Event-Engine Registry — the single source of truth for event types and the
 * modules each type composes. Both the dynamic event builder (wizard) and the
 * live-event runtime read from here, so NO code should branch on
 * `if (event.type === 'CTF')` — it asks the registry instead via `hasModule`.
 *
 * Mirrors the RBAC catalog pattern (lib/rbac/catalog.ts): this same data is
 * upserted into the `event_types` / `event_modules` / `event_type_modules`
 * tables by the backend seed.
 */

export type ModuleKey =
  | 'basics'
  | 'schedule'
  | 'registration'
  | 'team_management'
  | 'project_submission'
  | 'judging'
  | 'challenge_engine'
  | 'flag_submission'
  | 'scoreboard'
  | 'quiz_engine'
  | 'dataset_upload'
  | 'live_ranking'
  | 'mentor_sessions'
  | 'sponsors'
  | 'announcements'
  | 'certificates'
  | 'prizes'
  | 'publish';

export type AccentKey = 'emerald' | 'red' | 'blue' | 'purple' | 'amber' | 'pink' | 'cyan';

export type ModuleCategory = 'core' | 'participation' | 'evaluation' | 'engagement' | 'publish';

export interface EventModuleDef {
  key: ModuleKey;
  name: string;
  description: string;
  category: ModuleCategory;
  /** Renders a step in the event builder wizard. */
  hasConfigStep: boolean;
  /** Gates a feature on the live event (tab / button / page). */
  runtimeFeature: boolean;
}

export interface EventTypeDef {
  key: string;
  name: string;
  /** lucide-react icon name, resolved by consumers via an icon map. */
  icon: string;
  description: string;
  accent: AccentKey;
  /** Ordered module list — drives wizard steps AND runtime features. */
  modules: ModuleKey[];
}

// ─── Module catalog ───────────────────────────────────────────────

export const EVENT_MODULES: Record<ModuleKey, EventModuleDef> = {
  basics:             { key: 'basics',             name: 'Basic Info',          description: 'Title, description, theme, branding',          category: 'core',          hasConfigStep: true,  runtimeFeature: false },
  schedule:           { key: 'schedule',           name: 'Dates & Schedule',    description: 'Start/end, deadlines, agenda items',           category: 'core',          hasConfigStep: true,  runtimeFeature: true  },
  registration:       { key: 'registration',       name: 'Registration',        description: 'Sign-up, approval workflow, capacity',         category: 'participation', hasConfigStep: true,  runtimeFeature: true  },
  team_management:    { key: 'team_management',    name: 'Team Settings',       description: 'Team sizes, solo allowance, formation',        category: 'participation', hasConfigStep: true,  runtimeFeature: true  },
  project_submission: { key: 'project_submission', name: 'Submission',          description: 'Project submission with links & files',        category: 'participation', hasConfigStep: true,  runtimeFeature: true  },
  judging:            { key: 'judging',            name: 'Judging Rubric',      description: 'Criteria, weights, scoring',                   category: 'evaluation',    hasConfigStep: true,  runtimeFeature: true  },
  challenge_engine:   { key: 'challenge_engine',   name: 'Challenges',          description: 'Challenge bank with categories & points',      category: 'evaluation',    hasConfigStep: true,  runtimeFeature: true  },
  flag_submission:    { key: 'flag_submission',    name: 'Flag Submission',     description: 'Server-validated flag capture',                category: 'evaluation',    hasConfigStep: false, runtimeFeature: true  },
  scoreboard:         { key: 'scoreboard',         name: 'Scoreboard',          description: 'Ranked standings',                             category: 'evaluation',    hasConfigStep: false, runtimeFeature: true  },
  quiz_engine:        { key: 'quiz_engine',        name: 'Question Bank',       description: 'Quiz questions and timer settings',            category: 'evaluation',    hasConfigStep: true,  runtimeFeature: true  },
  dataset_upload:     { key: 'dataset_upload',     name: 'Dataset',             description: 'Provide datasets for AI/ML competitions',      category: 'evaluation',    hasConfigStep: true,  runtimeFeature: true  },
  live_ranking:       { key: 'live_ranking',       name: 'Live Ranking',        description: 'Real-time leaderboard updates',                category: 'engagement',    hasConfigStep: false, runtimeFeature: true  },
  mentor_sessions:    { key: 'mentor_sessions',    name: 'Mentors',             description: 'Mentor pool & session requests',               category: 'engagement',    hasConfigStep: true,  runtimeFeature: true  },
  sponsors:           { key: 'sponsors',           name: 'Sponsors',            description: 'Sponsor tiers & logos',                        category: 'engagement',    hasConfigStep: true,  runtimeFeature: true  },
  announcements:      { key: 'announcements',      name: 'Announcements',       description: 'Broadcast updates to participants',            category: 'engagement',    hasConfigStep: false, runtimeFeature: true  },
  certificates:       { key: 'certificates',       name: 'Certificates',        description: 'Auto-generated participation certificates',     category: 'engagement',    hasConfigStep: true,  runtimeFeature: true  },
  prizes:             { key: 'prizes',             name: 'Prizes & Awards',     description: 'Prize tiers and award categories',             category: 'engagement',    hasConfigStep: true,  runtimeFeature: true  },
  publish:            { key: 'publish',            name: 'Publish',             description: 'Visibility, slug, launch announcement',        category: 'publish',       hasConfigStep: true,  runtimeFeature: false },
};

// ─── Event-type registry (8 data-driven types) ────────────────────

export const EVENT_TYPES: EventTypeDef[] = [
  {
    key: 'STANDARD_HACKATHON', name: 'Hackathon', icon: 'Trophy', accent: 'emerald',
    description: 'Teams build projects, judges score with a rubric.',
    modules: ['basics', 'schedule', 'registration', 'team_management', 'project_submission', 'judging', 'prizes', 'sponsors', 'announcements', 'certificates', 'publish'],
  },
  {
    key: 'CTF', name: 'Capture The Flag', icon: 'Shield', accent: 'red',
    description: 'Solve security challenges, submit flags for points.',
    modules: ['basics', 'schedule', 'registration', 'team_management', 'challenge_engine', 'flag_submission', 'scoreboard', 'live_ranking', 'announcements', 'prizes', 'publish'],
  },
  {
    key: 'QUIZ', name: 'Quiz Competition', icon: 'ListChecks', accent: 'blue',
    description: 'Timed question rounds with live ranking.',
    modules: ['basics', 'schedule', 'registration', 'quiz_engine', 'scoreboard', 'live_ranking', 'prizes', 'publish'],
  },
  {
    key: 'SECURE_CODING', name: 'Secure Coding', icon: 'ShieldCheck', accent: 'cyan',
    description: 'Find & fix vulnerabilities, scored via challenges.',
    modules: ['basics', 'schedule', 'registration', 'challenge_engine', 'flag_submission', 'scoreboard', 'judging', 'prizes', 'publish'],
  },
  {
    key: 'AI_COMPETITION', name: 'AI / ML Competition', icon: 'Sparkles', accent: 'blue',
    description: 'Train models on a dataset, ranked by metric.',
    modules: ['basics', 'schedule', 'registration', 'team_management', 'dataset_upload', 'project_submission', 'live_ranking', 'scoreboard', 'prizes', 'publish'],
  },
  {
    key: 'GAME_JAM', name: 'Game Jam', icon: 'Gamepad2', accent: 'purple',
    description: 'Build a game in a fixed time window.',
    modules: ['basics', 'schedule', 'registration', 'team_management', 'project_submission', 'judging', 'prizes', 'sponsors', 'publish'],
  },
  {
    key: 'PITCH_EVENT', name: 'Pitch Event', icon: 'Mic', accent: 'pink',
    description: 'Idea / business pitch, no code required.',
    modules: ['basics', 'schedule', 'registration', 'project_submission', 'judging', 'prizes', 'sponsors', 'publish'],
  },
  {
    key: 'TECHNICAL_FEST', name: 'Technical Fest', icon: 'CalendarDays', accent: 'amber',
    description: 'Multi-track technical festival with many activities.',
    modules: ['basics', 'schedule', 'registration', 'team_management', 'project_submission', 'judging', 'sponsors', 'announcements', 'certificates', 'prizes', 'publish'],
  },
];

const TYPE_BY_KEY: Record<string, EventTypeDef> = Object.fromEntries(
  EVENT_TYPES.map((t) => [t.key, t]),
);

const DEFAULT_TYPE = EVENT_TYPES[0];

// ─── Helpers ──────────────────────────────────────────────────────

export function getEventType(key: string | undefined): EventTypeDef {
  return (key && TYPE_BY_KEY[key]) || DEFAULT_TYPE;
}

/** All modules for a type, in declared order. */
export function getModulesForType(key: string | undefined): EventModuleDef[] {
  return getEventType(key).modules.map((m) => EVENT_MODULES[m]);
}

/** Only the modules that render a wizard config step, in order. */
export function getConfigSteps(key: string | undefined): EventModuleDef[] {
  return getModulesForType(key).filter((m) => m.hasConfigStep);
}

/** Runtime feature gate — replaces every `type === 'CTF'` style check. */
export function hasModule(typeKey: string | undefined, moduleKey: ModuleKey): boolean {
  return getEventType(typeKey).modules.includes(moduleKey);
}
