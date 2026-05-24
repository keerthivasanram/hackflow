const mongoose = require('mongoose');

const { Schema } = mongoose;

// String _id so we can seed frontend-style ids ('hack-1', 'team-1') and new
// docs still get a unique id. toJSON maps _id → id and strips internals.
function genId() {
  return new mongoose.Types.ObjectId().toString();
}

const baseOpts = {
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform(_doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      delete ret.password;
      return ret;
    },
  },
};

function model(name, definition, extra = {}) {
  const schema = new Schema(
    { _id: { type: String, default: genId }, ...definition },
    { ...baseOpts, ...extra },
  );
  return mongoose.models[name] || mongoose.model(name, schema);
}

const Mixed = Schema.Types.Mixed;

// ─── Identity / RBAC ──────────────────────────────────────────────
const User = model('User', {
  name: { type: String, required: true },
  username: { type: String, index: true },
  email: { type: String, required: true, unique: true, lowercase: true, index: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['PARTICIPANT', 'ORGANIZER', 'JUDGE', 'ADMIN'], default: 'PARTICIPANT' },
  // Explicit RBAC system-role key (e.g. SUPER_ADMIN). When set, it wins over the legacy `role`
  // for permission resolution — this is how platform-team members get platform:* grants.
  roleKey: String,
  bio: String,
  skills: { type: [String], default: [] },
  college: String,
  company: String,
  githubUrl: String,
  linkedinUrl: String,
  avatarUrl: String,
  isVerified: { type: Boolean, default: false },
  institutionId: String,
  institutionName: String,
  roleId: String,
  // auth flow tokens
  verifyToken: String,
  resetToken: String,
  resetTokenExpires: Date,
});

const Institution = model('Institution', {
  name: { type: String, required: true },
  slug: String,
  type: { type: String, default: 'COLLEGE' },
  logoUrl: String,
  domain: String,
});

const OrganizationMembership = model('OrganizationMembership', {
  userId: { type: String, index: true },
  userName: String,
  userEmail: String,
  userAvatarUrl: String,
  organizationId: { type: String, index: true },
  organizationName: String,
  roleId: String,
  roleKey: String,
  roleName: String,
  scope: { type: String, default: 'ORG' },
  status: { type: String, default: 'ACTIVE' },
  invitedById: String,
  invitationId: String,
  activatedAt: Date,
});

// Custom (institution-defined) roles. System roles live in the RBAC catalog.
const ManagedRole = model('ManagedRole', {
  key: String,
  name: String,
  description: String,
  isSystem: { type: Boolean, default: false },
  institutionId: { type: String, index: true },
  priority: { type: Number, default: 45 },
  permissions: { type: [String], default: [] },
});

// Per-institution permission overrides for SYSTEM roles (keyed by institutionId+roleKey).
const RoleOverride = model('RoleOverride', {
  institutionId: { type: String, index: true },
  roleKey: { type: String, index: true },
  permissions: { type: [String], default: [] },
});

// ─── Events ───────────────────────────────────────────────────────
const Hackathon = model('Hackathon', {
  title: { type: String, required: true },
  description: String,
  theme: String,
  rules: String,
  startDate: Date,
  endDate: Date,
  submissionDeadline: Date,
  registrationDeadline: Date,
  prizePool: String,
  bannerUrl: String,
  logoUrl: String,
  maxTeamSize: { type: Number, default: 4 },
  minTeamSize: { type: Number, default: 1 },
  status: { type: String, default: 'DRAFT', index: true },
  type: { type: String, default: 'HACKATHON' },
  typeKey: String,
  visibility: { type: String, default: 'PUBLIC' },
  mode: { type: String, default: 'ONLINE' },
  location: String,
  tags: { type: [String], default: [] },
  requireApproval: { type: Boolean, default: false },
  allowSoloTeams: { type: Boolean, default: true },
  organizerId: String,
  institutionId: { type: String, index: true },
  institutionName: String,
  accessMode: { type: String, default: 'PUBLIC' },
  eventInviteToken: String,
  isResultsPublished: { type: Boolean, default: false },
  winners: { type: [Mixed], default: [] },
  prizes: { type: [Mixed], default: [] },
  challenges: { type: [Mixed], default: [] },
  publishedAt: Date,
  teamCount: { type: Number, default: 0 },
  submissionCount: { type: Number, default: 0 },
  registeredCount: { type: Number, default: 0 },
});

const Registration = model('Registration', {
  hackathonId: { type: String, index: true },
  userId: String,
  teamId: String,
  status: { type: String, default: 'PENDING' },
  registeredAt: { type: Date, default: Date.now },
  approvedAt: Date,
  approvedBy: String,
  rejectionReason: String,
  formData: Mixed,
  user: Mixed,
  team: Mixed,
});

const Team = model('Team', {
  name: { type: String, required: true },
  hackathonId: { type: String, index: true },
  leaderId: String,
  isComplete: { type: Boolean, default: false },
  isOpen: { type: Boolean, default: true },
  lookingForSkills: { type: [String], default: [] },
  organization: String,
  members: { type: [Mixed], default: [] },
  invites: { type: [Mixed], default: [] },
  submissionId: String,
  registrationStatus: String,
});

const Submission = model('Submission', {
  teamId: { type: String, index: true },
  team: Mixed,
  hackathonId: { type: String, index: true },
  projectTitle: { type: String, required: true },
  description: String,
  githubLink: String,
  demoVideoUrl: String,
  techStack: { type: [String], default: [] },
  isLocked: { type: Boolean, default: false },
  isDraft: { type: Boolean, default: true },
  submittedAt: Date,
  files: { type: [Mixed], default: [] },
});

// ─── Judging ──────────────────────────────────────────────────────
const Score = model('Score', {
  judgeId: { type: String, index: true },
  judge: Mixed,
  submissionId: { type: String, index: true },
  innovation: Number,
  technicalComplexity: Number,
  uiUx: Number,
  scalability: Number,
  presentation: Number,
  total: Number,
});

const Feedback = model('Feedback', {
  judgeId: { type: String, index: true },
  judge: Mixed,
  submissionId: { type: String, index: true },
  text: String,
});

const Judge = model('Judge', {
  userId: String,
  user: Mixed,
  hackathonId: { type: String, index: true },
  hackathon: Mixed,
  assignedAt: { type: Date, default: Date.now },
});

// ─── Comms ────────────────────────────────────────────────────────
const Notification = model('Notification', {
  userId: { type: String, index: true },
  type: String,
  message: String,
  metadata: Mixed,
  isRead: { type: Boolean, default: false },
});

const Announcement = model('Announcement', {
  hackathonId: { type: String, index: true },
  title: String,
  body: String,
  isPublished: { type: Boolean, default: true },
});

const ActivityEntry = model('ActivityEntry', {
  organizationId: { type: String, index: true },
  actorId: String,
  actorName: String,
  action: String,
  targetType: String,
  targetId: String,
  metadata: Mixed,
});

const Invitation = model('Invitation', {
  token: { type: String, index: true },
  email: String,
  institutionId: String,
  institutionName: String,
  roleId: String,
  roleKey: String,
  roleName: String,
  kind: String,
  invitedById: String,
  invitedByName: String,
  status: { type: String, default: 'PENDING' },
  expiresAt: Date,
  acceptedAt: Date,
});

const EventInviteLink = model('EventInviteLink', {
  token: { type: String, index: true },
  eventId: { type: String, index: true },
  eventTitle: String,
  institutionId: String,
  institutionName: String,
  createdById: String,
  createdByName: String,
  expiresAt: Date,
  maxUses: Number,
  usedCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
});

// ─── Platform / orgs / challenges ─────────────────────────────────
const Organization = model('Organization', {
  name: String,
  slug: String,
  type: { type: String, default: 'COLLEGE' },
  status: { type: String, default: 'PENDING_SETUP' },
  domain: String,
  hodName: String,
  userCount: { type: Number, default: 0 },
  eventCount: { type: Number, default: 0 },
  verified: { type: Boolean, default: false },
  trustScore: { type: Number, default: 50 },
});

const OrganizationRequest = model('OrganizationRequest', {
  orgName: String,
  orgType: { type: String, default: 'COLLEGE' },
  contactName: String,
  contactEmail: String,
  website: String,
  expectedUsers: Number,
  message: String,
  status: { type: String, default: 'PENDING', index: true },
  reviewedAt: Date,
  rejectionReason: String,
  createdInstitutionId: String,
});

const Challenge = model('Challenge', {
  hackathonId: { type: String, index: true },
  title: String,
  description: String,
  category: String,
  difficulty: String,
  basePoints: { type: Number, default: 100 },
  currentPoints: { type: Number, default: 100 },
  flagFormat: { type: String, default: 'HACKFLOW{...}' },
  attachmentUrls: { type: [String], default: [] },
  isReleased: { type: Boolean, default: true },
  authorId: String,
  hints: { type: [Mixed], default: [] },
  solveCount: { type: Number, default: 0 },
});

module.exports = {
  User, Institution, OrganizationMembership, ManagedRole, RoleOverride, Hackathon,
  Registration, Team, Submission, Score, Feedback, Judge, Notification, Announcement,
  ActivityEntry, Invitation, EventInviteLink, Organization, OrganizationRequest, Challenge,
};
