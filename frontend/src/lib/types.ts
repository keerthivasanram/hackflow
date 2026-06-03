// Enums
export type Role = 'PARTICIPANT' | 'ORGANIZER' | 'JUDGE' | 'ADMIN';
export type HackathonStatus = 'DRAFT' | 'PENDING_REVIEW' | 'PUBLISHED' | 'UPCOMING' | 'ACTIVE' | 'JUDGING' | 'COMPLETED' | 'REJECTED' | 'ARCHIVED';
export type InviteStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'EXPIRED';
export type NotificationType =
  | 'TEAM_INVITE'
  | 'SUBMISSION_CONFIRMED'
  | 'DEADLINE_REMINDER'
  | 'JUDGE_FEEDBACK'
  | 'WINNER_ANNOUNCED'
  | 'ANNOUNCEMENT'
  | 'HACKATHON_PUBLISHED'
  | 'REGISTRATION_OPENED'
  | 'REGISTRATION_APPROVED'
  | 'REGISTRATION_WAITLISTED'
  | 'REGISTRATION_REJECTED'
  | 'CHALLENGE_RELEASED'
  | 'TEAM_JOIN_REQUEST'
  | 'FLAG_SOLVED'
  | 'INVITE_SENT'
  | 'INVITE_ACCEPTED'
  | 'MEMBER_JOINED'
  | 'ROLE_ASSIGNED'
  | 'ROLE_MODIFIED'
  | 'EVENT_ASSIGNED'
  | 'MEMBERSHIP_SUSPENDED';
export type FileType = 'PDF' | 'PPT' | 'IMAGE' | 'VIDEO' | 'OTHER';

// ─── Platform Control Center ──────────────────────────────────────
export type FlagSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type FlagStatus = 'OPEN' | 'REVIEWING' | 'RESOLVED' | 'DISMISSED';
export type FlagType = 'EVENT' | 'SUBMISSION' | 'TEAM' | 'USER' | 'REGISTRATION';
export type BroadcastAudience = 'ALL' | 'ORGANIZATION' | 'EVENT';
export type BroadcastSeverity = 'INFO' | 'WARNING' | 'CRITICAL';
export type TicketCategory = 'ABUSE' | 'PAYMENT' | 'TECHNICAL' | 'OTHER';
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
export type ActivityKind = 'EVENT_CREATED' | 'FLAGGED_SUBMISSION' | 'REGISTRATION_SPIKE' | 'SUSPICIOUS_TEAM' | 'JUDGE_CONFLICT' | 'ORG_REQUEST' | 'EVENT_PUBLISHED' | 'FLAG_SOLVED';

export interface LiveStats {
  onlineUsers: number;
  activeEvents: number;
  liveSubmissions: number;
  onlineJudges: number;
  trafficRpm: number;
  openFlags: number;
  pendingApprovals: number;
}

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  text: string;
  org?: string;
  severity: 'info' | 'warning' | 'critical';
  at: string;
}

export interface ModerationFlag {
  id: string;
  type: FlagType;
  target: string;
  reason: string;
  severity: FlagSeverity;
  status: FlagStatus;
  org?: string;
  createdAt: string;
}

export interface Broadcast {
  id: string;
  title: string;
  body: string;
  audience: BroadcastAudience;
  audienceLabel?: string;
  severity: BroadcastSeverity;
  sentAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  description: string;
  category: TicketCategory;
  status: TicketStatus;
  priority: number;
  org?: string;
  openedBy: string;
  assignedTo?: string;
  createdAt: string;
}

export interface FeatureFlag {
  key: string;
  name: string;
  description: string;
  enabled: boolean;
  scope: 'GLOBAL' | 'ORG';
}

export interface AuditEntry {
  id: string;
  actorName: string;
  action: string;
  targetType: string;
  target: string;
  ip?: string;
  createdAt: string;
}

export interface SystemHealth {
  apiUptime: number;
  storageUsedPct: number;
  apiErrorsPerMin: number;
  realtimeConnections: number;
  queueDepth: number;
  dbLatencyMs: number;
}

export interface PlatformAnalytics {
  totalEvents: number;
  activeColleges: number;
  participationGrowth: { label: string; value: number }[];
  popularCategories: { label: string; value: number }[];
  geoSplit: { label: string; value: number }[];
}

// Stage 14 — real aggregated analytics from the backend.
export interface Series { label: string; value: number }

export interface PlatformAnalyticsV2 {
  totals: {
    events: number;
    activeColleges: number;
    users: number;
    teams: number;
    registrations: number;
    submissions: number;
    solves: number;
    flagAttempts: number;
    certificatesIssued: number;
    bankChallenges: number;
    bankAssignments: number;
  };
  eventStatusBreakdown: Series[];
  eventCreationTrend: Series[];
  userGrowthTrend: Series[];
  submissionTrend: Series[];
  solveTrend: Series[];
  eventTypeMix: Series[];
  popularCategories: Series[];
  topOrgsByEvents: Series[];
  antiCheat: { flagSuccessRate: number; rateLimitedTeams: number };
  bankHealth: {
    averageFreshness: number;
    retiredCount: number;
    mostReusedChallenges: Series[];
  };
}

export interface OrgAnalytics {
  totals: {
    events: number;
    members: number;
    registrations: number;
    teams: number;
    submissions: number;
    solves: number;
    certificatesIssued: number;
  };
  eventStatusBreakdown: Series[];
  funnel: Series[];
  eventCreationTrend: Series[];
  submissionTrend: Series[];
  solveTrend: Series[];
  topEventsByParticipation: Series[];
  eventTypeMix: Series[];
}

export interface ReviewEvent {
  id: string;
  title: string;
  org: string;
  type: string;
  submittedAt: string;
  status: 'PENDING_REVIEW';
}

// ─── Multi-tenant org hierarchy & onboarding ──────────────────────
export type InstitutionStatus = 'PENDING_SETUP' | 'ACTIVE' | 'SUSPENDED';
export type OrgRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type InvitationKind = 'ORG_ADMIN' | 'MEMBER';

export interface OrganizationRequest {
  id: string;
  orgName: string;
  orgType: InstitutionType;
  contactName: string;
  contactEmail: string;
  website?: string;
  expectedUsers?: number;
  message?: string;
  status: OrgRequestStatus;
  reviewedById?: string;
  reviewedAt?: string;
  rejectionReason?: string;
  createdInstitutionId?: string;
  createdAt: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  type: InstitutionType;
  status: InstitutionStatus;
  domain?: string;
  hodUserId?: string;
  hodName?: string;
  userCount?: number;
  eventCount?: number;
  verified?: boolean;
  trustScore?: number;
  createdAt: string;
}

export interface Invitation {
  id: string;
  institutionId: string;
  institutionName?: string;
  email: string;
  roleId: string;
  roleName?: string;
  roleKey?: string;
  kind: InvitationKind;
  status: InviteStatus;
  token: string;
  invitedById?: string;
  invitedByName?: string;
  expiresAt: string;
  acceptedAt?: string;
  createdAt: string;
}

/** Controls who can view and register for an org-owned event. */
export type EventAccessMode = 'PUBLIC' | 'ORG_MEMBERS_ONLY' | 'INVITE_LINK';

/** A shareable token link for joining a private org event. */
export interface EventInviteLink {
  id: string;
  eventId: string;
  eventTitle: string;
  institutionId: string;
  institutionName: string;
  token: string;
  createdById: string;
  createdByName?: string;
  expiresAt: string;
  maxUses?: number;
  usedCount: number;
  isActive: boolean;
  createdAt: string;
}

export interface PlatformStats {
  totalOrganizations: number;
  pendingRequests: number;
  activeOrganizations: number;
  suspendedOrganizations: number;
  totalUsers: number;
  totalEvents: number;
}

// Event types are now data-driven via lib/event-engine/registry.ts.
// This union lists the seeded keys for ergonomics; the registry is the
// runtime source of truth.
export type EventType =
  | 'STANDARD_HACKATHON'
  | 'CTF'
  | 'QUIZ'
  | 'SECURE_CODING'
  | 'AI_COMPETITION'
  | 'GAME_JAM'
  | 'PITCH_EVENT'
  | 'TECHNICAL_FEST';

// Re-export the module key type so consumers can import from one place.
export type { ModuleKey } from '@/lib/event-engine/registry';

export type EventVisibility = 'PUBLIC' | 'UNLISTED' | 'PRIVATE';
export type EventMode = 'ONLINE' | 'IN_PERSON' | 'HYBRID';
export type DifficultyLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'MIXED';
export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'WAITLISTED' | 'REJECTED' | 'WITHDRAWN';
export type ChallengeCategory =
  | 'WEB'
  | 'CRYPTO'
  | 'REVERSE_ENG'
  | 'PWN'
  | 'FORENSICS'
  | 'OSINT'
  | 'MOBILE'
  | 'CLOUD'
  | 'HARDWARE'
  | 'MISC';
export type ChallengeDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'INSANE';
export type SponsorTier = 'PLATINUM' | 'GOLD' | 'SILVER' | 'BRONZE' | 'COMMUNITY';
export type ScheduleItemType =
  | 'OPENING'
  | 'WORKSHOP'
  | 'TALK'
  | 'CHECKPOINT'
  | 'MEAL_BREAK'
  | 'SOCIAL'
  | 'JUDGING'
  | 'CLOSING';

// RBAC
export type InstitutionType = 'COLLEGE' | 'UNIVERSITY' | 'COMPANY' | 'COMMUNITY';

export interface Institution {
  id: string;
  name: string;
  slug: string;
  type: InstitutionType;
  logoUrl?: string;
  domain?: string;
  /** Platform-verified flag — surfaced as a check on the org profile / module. */
  verified?: boolean;
}

export interface UserRole {
  id: string;
  key: string; // e.g., "INSTITUTION_HOD"
  name: string;
  description?: string;
  institutionId?: string;
  isSystem: boolean;
  priority: number;
}

// User
export interface User {
  id: string;
  name: string;
  username?: string;
  email: string;
  role: Role; // legacy enum — kept for backward compat
  isVerified: boolean;
  bio?: string;
  skills: string[];
  college?: string;
  company?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  // RBAC enrichment (loaded on login / getMe).
  // `institution`/`roleRef`/`permissions` are DERIVED from the active membership.
  permissions?: string[];
  roleRef?: UserRole;
  institution?: Institution;
  memberships?: OrganizationMembership[];
}

// ─── Identity → Membership → Role backbone ────────────────────────
export type RoleScope = 'PLATFORM' | 'ORG' | 'EVENT';
export type MembershipStatus = 'PENDING' | 'INVITED' | 'ACCEPTED' | 'ACTIVE' | 'SUSPENDED' | 'REVOKED';

/** Canonical link between a user, an organization, and the role they hold there. */
export interface OrganizationMembership {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  userAvatarUrl?: string;
  organizationId: string;
  organizationName?: string;
  roleId: string;
  roleKey: string;
  roleName?: string;
  status: MembershipStatus;
  scope: RoleScope;
  invitedById?: string;
  invitationId?: string;
  createdAt: string;
  activatedAt?: string;
}

// Prize
export interface Prize {
  id: string;
  rank: number;
  title: string;
  description?: string;
  amount?: string;
  hackathonId: string;
}

// Hackathon
export interface Hackathon {
  id: string;
  title: string;
  description: string;
  theme?: string;
  rules?: string;
  startDate: string;
  endDate: string;
  submissionDeadline: string;
  registrationDeadline?: string;
  prizePool?: string;
  bannerUrl?: string;
  logoUrl?: string;
  maxTeamSize: number;
  minTeamSize: number;
  status: HackathonStatus;
  type: EventType;
  /** Data-driven event type key (registry). Preferred over `type`. */
  typeKey?: string;
  /** Enabled module keys (derived from the type registry at runtime). */
  enabledModules?: import('@/lib/event-engine/registry').ModuleKey[];
  visibility: EventVisibility;
  mode: EventMode;
  location?: string;
  maxParticipants?: number;
  maxTeams?: number;
  maxTeamsPerOrg?: number;
  difficultyLevel?: DifficultyLevel;
  eligibility?: string;
  tags: string[];
  registrationFee?: number;
  requireApproval: boolean;
  allowSoloTeams: boolean;
  teamFormationDeadline?: string;
  region?: string;
  slug?: string;
  codeOfConduct?: string;
  registrationFormSchema?: RegistrationFormSchema;
  publishedAt?: string;
  fanoutReachCount?: number;
  organizerId: string;
  organizer?: Pick<User, 'id' | 'name' | 'avatarUrl'>;
  /** Org-owned private event. When set, access is restricted by accessMode. */
  institutionId?: string;
  institutionName?: string;
  /** 'PUBLIC' (default) = everyone. 'ORG_MEMBERS_ONLY' = org members. 'INVITE_LINK' = org members + invite token. */
  accessMode?: EventAccessMode;
  /** The active event invite token (used when accessMode === 'INVITE_LINK'). */
  eventInviteToken?: string;
  /** HOD toggles this ON to reveal leaderboard/results to org participants. */
  isResultsPublished?: boolean;
  /** Declared winners (organizer picks a team per prize tier). */
  winners?: WinnerEntry[];
  prizes?: Prize[];
  challenges?: Challenge[];
  sponsors?: Sponsor[];
  scheduleItems?: ScheduleItem[];
  judgingCriteria?: JudgingCriterion[];
  teamCount?: number;
  submissionCount?: number;
  registeredCount?: number;
  createdAt: string;
  updatedAt: string;
  // ── Lifecycle (Phase 3) — decorated by backend on every read ──
  /** Authoritative status from the state machine (computed from dates). */
  effectiveStatus?: HackathonStatus;
  /** True when the event is in a read-only terminal/closed state. */
  isReadOnly?: boolean;
  /** True only when participants can edit/submit. */
  submissionsOpen?: boolean;
  /** True only during the judging window. */
  judgingOpen?: boolean;
  /** ISO timestamp the next phase transition fires at, or null. */
  countdownTo?: string | null;
  /** Human label for the countdown ('starts', 'submissions close', 'judging closes'). */
  countdownLabel?: string | null;
  judgingDeadline?: string;
  completedAt?: string;
  archivedAt?: string;
  archiveDate?: string;
}

/** The platform's generic event record. Aliased to Hackathon during the
 *  migration to a "Technical Competition OS" — the table stays `hackathons`. */
export type Event = Hackathon;

export interface EventModuleConfigEntry {
  moduleKey: import('@/lib/event-engine/registry').ModuleKey;
  configJson: Record<string, unknown>;
  enabled: boolean;
}

// Event extras
export interface RegistrationFormField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'number';
  required: boolean;
  options?: string[];
  placeholder?: string;
}

export interface RegistrationFormSchema {
  fields: RegistrationFormField[];
}

export interface Registration {
  id: string;
  hackathonId: string;
  userId: string;
  teamId?: string;
  status: RegistrationStatus;
  registeredAt: string;
  approvedAt?: string;
  approvedBy?: string;
  rejectionReason?: string;
  formData?: Record<string, string | number | boolean>;
  user?: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl' | 'college' | 'company'>;
  team?: Pick<Team, 'id' | 'name'>;
}

export interface Sponsor {
  id: string;
  hackathonId: string;
  name: string;
  logoUrl?: string;
  tier: SponsorTier;
  websiteUrl?: string;
  order: number;
}

export interface ScheduleItem {
  id: string;
  hackathonId: string;
  title: string;
  description?: string;
  startTime: string;
  endTime: string;
  type: ScheduleItemType;
  location?: string;
  speakerName?: string;
  speakerBio?: string;
}

export interface JudgingCriterion {
  id: string;
  hackathonId: string;
  name: string;
  description?: string;
  weight: number;
  maxScore: number;
  order: number;
}

// CTF / Challenge entities
export interface Challenge {
  id: string;
  hackathonId: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  difficulty: ChallengeDifficulty;
  basePoints: number;
  currentPoints?: number;
  flagFormat: string;
  attachmentUrls: string[];
  isReleased: boolean;
  releasedAt?: string;
  scheduledRelease?: string;
  authorId: string;
  author?: Pick<User, 'id' | 'name'>;
  hints?: Hint[];
  solveCount?: number;
  solvedByMyTeam?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Hint {
  id: string;
  challengeId: string;
  text: string;
  pointCost: number;
  order: number;
  revealed?: boolean;
}

export interface Solve {
  id: string;
  challengeId: string;
  teamId: string;
  team?: Pick<Team, 'id' | 'name'>;
  solverId: string;
  solver?: Pick<User, 'id' | 'name'>;
  pointsAwarded: number;
  isFirstBlood: boolean;
  solvedAt: string;
}

export interface FlagSubmissionResult {
  isCorrect: boolean;
  pointsAwarded?: number;
  isFirstBlood?: boolean;
  message: string;
}

// Team
export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  user: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl' | 'skills'>;
  isLeader: boolean;
  joinedAt: string;
}

export interface TeamInvite {
  id: string;
  teamId: string;
  senderId: string;
  sender?: Pick<User, 'id' | 'name'>;
  receiverId: string;
  receiver?: Pick<User, 'id' | 'name' | 'email'>;
  status: InviteStatus;
  token: string;
  expiresAt: string;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  hackathonId: string;
  hackathon?: Pick<Hackathon, 'id' | 'title' | 'status' | 'submissionDeadline'>;
  leaderId: string;
  isComplete: boolean;
  isOpen?: boolean;
  lookingForSkills?: string[];
  ctfPoints?: number;
  organization?: string;
  members: TeamMember[];
  invites?: TeamInvite[];
  submissionId?: string;
  registrationStatus?: RegistrationStatus;
  createdAt: string;
  updatedAt: string;
}

// Submission file (Stage 9 — real uploads). Backend returns the new shape;
// legacy aliases (fileUrl/fileName/fileSize) kept optional for any old data
// still in dev databases. Readers should use `url ?? fileUrl`, etc.
export interface SubmissionFile {
  id: string;
  submissionId?: string;
  /** Server URL — `/uploads/<scope>/<storedName>`. Use absoluteUploadUrl() for an absolute href. */
  url?: string;
  name?: string;
  size?: number;
  mimeType?: string;
  storedName?: string;
  scope?: string;
  uploadedAt: string;
  // Legacy field names — present on old data only.
  fileUrl?: string;
  fileName?: string;
  fileSize?: number;
  fileType?: FileType;
}

export interface Submission {
  id: string;
  teamId: string;
  team?: Pick<Team, 'id' | 'name'>;
  /** The event this submission belongs to (set on create; enables per-event grouping). */
  hackathonId?: string;
  projectTitle: string;
  description: string;
  githubLink?: string;
  demoVideoUrl?: string;
  techStack: string[];
  isLocked: boolean;
  isDraft: boolean;
  submittedAt?: string;
  files?: SubmissionFile[];
  scores?: Score[];
  feedbacks?: Feedback[];
  averageScore?: number;
  rank?: number;
  createdAt: string;
  updatedAt: string;
}

// Judge
export interface Judge {
  id: string;
  userId: string;
  user?: Pick<User, 'id' | 'name' | 'email' | 'avatarUrl'>;
  hackathonId: string;
  hackathon?: Pick<Hackathon, 'id' | 'title'>;
  assignedAt: string;
  scoredCount?: number;
  totalCount?: number;
}

export interface Score {
  id: string;
  judgeId: string;
  judge?: Pick<User, 'id' | 'name'>;
  submissionId: string;
  innovation: number;
  technicalComplexity: number;
  uiUx: number;
  scalability: number;
  presentation: number;
  total: number;
  createdAt: string;
  updatedAt: string;
}

export interface Feedback {
  id: string;
  judgeId: string;
  judge?: Pick<User, 'id' | 'name' | 'avatarUrl'>;
  submissionId: string;
  text: string;
  createdAt: string;
}

/** A declared winner for an event, tied to a prize tier (or rank fallback). */
export interface WinnerEntry {
  rank: number;
  prizeId?: string;
  prizeTitle?: string;
  teamId: string;
  teamName: string;
  submissionId: string;
  projectTitle: string;
}

// Announcement
export interface Announcement {
  id: string;
  hackathonId: string;
  title: string;
  body: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

// Notification
export interface Notification {
  id: string;
  userId: string;
  type: NotificationType;
  message: string;
  isRead: boolean;
  metadata?: Record<string, string>;
  createdAt: string;
}

// Leaderboard
export interface LeaderboardEntry {
  rank: number;
  totalScore: number;
  judgeCount: number;
  submission: Pick<Submission, 'id' | 'projectTitle' | 'techStack' | 'githubLink'> & { team?: Pick<Team, 'id' | 'name'> };
  scores?: Array<Score & { isOutlier?: boolean }>;
  /** Per-criterion averages across all judges (0-10 each). Phase 5. */
  criterionAverages?: {
    innovation: number;
    technicalComplexity: number;
    uiUx: number;
    scalability: number;
    presentation: number;
  };
  /** Std-deviation of judge totals — high values signal judge disagreement. */
  scoreStdDev?: number;
  /** IDs of individual scores diverging >2σ from the mean. */
  outlierScoreIds?: string[];
}

// ScoreFormData
export interface ScoreFormData {
  innovation: number;
  technicalComplexity: number;
  uiUx: number;
  scalability: number;
  presentation: number;
  total?: number;
}

// API Response wrappers
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

// Form types
export interface LoginFormData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role: 'PARTICIPANT' | 'ORGANIZER';
  bio?: string;
  skills?: string[];
  college?: string;
  company?: string;
}

export interface HackathonFormData {
  title: string;
  description: string;
  theme?: string;
  rules?: string;
  startDate: string;
  endDate: string;
  submissionDeadline: string;
  prizePool?: string;
  maxTeamSize: number;
  minTeamSize: number;
  bannerUrl?: string;
  prizes: Array<{
    rank: number;
    title: string;
    description?: string;
    amount?: string;
  }>;
  /** Org-scoping: set when the event is private to an institution. */
  institutionId?: string;
  institutionName?: string;
  accessMode?: EventAccessMode;
}

export interface SubmissionFormData {
  projectTitle: string;
  description: string;
  githubLink?: string;
  demoVideoUrl?: string;
  techStack: string[];
  isDraft?: boolean;
}

export interface ScoreFormData {
  innovation: number;
  technicalComplexity: number;
  uiUx: number;
  scalability: number;
  presentation: number;
}
