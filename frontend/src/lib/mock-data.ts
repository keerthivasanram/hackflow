import type {
  User, Hackathon, Team, Submission, Judge, Score, Feedback,
  Announcement, Notification, LeaderboardEntry, TeamMember, Challenge,
  OrganizationRequest, Organization,
} from './types';
import { ALL_PERMISSION_KEYS, SYSTEM_ROLES, ROLE_PERMISSIONS, type SystemRoleKey } from './rbac/catalog';

function platformUser(id: string, name: string, email: string, roleKey: SystemRoleKey): User {
  const r = SYSTEM_ROLES.find((x) => x.key === roleKey)!;
  return {
    id, name, email, role: 'ADMIN', isVerified: true, bio: `Platform ${r.name}.`, skills: [],
    avatarUrl: undefined, createdAt: '2024-11-01T00:00:00Z', updatedAt: '2024-11-01T00:00:00Z',
    permissions: ROLE_PERMISSIONS[roleKey],
    roleRef: { id: `role-${roleKey.toLowerCase()}`, key: roleKey, name: r.name, description: r.description, isSystem: true, priority: r.priority },
    institution: undefined,
  };
}

/** Default College — the org these test accounts belong to (matches MOCK_INSTITUTION in auth.service). */
const DEFAULT_COLLEGE: User['institution'] = {
  id: 'inst-default', name: 'Default College', slug: 'default', type: 'COLLEGE', logoUrl: undefined, domain: '@hackflow.com',
};

/**
 * Pre-enriched organization-tier user (HOD / Coordinator / Staff), scoped to an
 * institution. `legacyRole` drives the post-login redirect in useAuth.
 */
function orgUser(id: string, name: string, email: string, roleKey: SystemRoleKey, legacyRole: User['role']): User {
  const r = SYSTEM_ROLES.find((x) => x.key === roleKey)!;
  return {
    id, name, email, role: legacyRole, isVerified: true, bio: `${r.name} at Default College.`, skills: [],
    avatarUrl: undefined, createdAt: '2025-01-05T00:00:00Z', updatedAt: '2025-01-05T00:00:00Z',
    permissions: ROLE_PERMISSIONS[roleKey],
    roleRef: { id: `role-${roleKey.toLowerCase()}`, key: roleKey, name: r.name, description: r.description, isSystem: true, priority: r.priority },
    institution: DEFAULT_COLLEGE,
  };
}

export const mockUsers: User[] = [
  {
    // Platform owner (us). SUPER_ADMIN, no institution — manages ALL orgs.
    // Pre-enriched so enrichWithRbac passes it through unchanged.
    id: 'owner-001', name: 'Platform Owner', email: 'owner@hackflow.com', role: 'ADMIN',
    isVerified: true, bio: 'HackFlow platform operator.', skills: [],
    avatarUrl: undefined, createdAt: '2024-11-01T00:00:00Z', updatedAt: '2024-11-01T00:00:00Z',
    permissions: ALL_PERMISSION_KEYS,
    roleRef: {
      id: 'role-super_admin', key: 'SUPER_ADMIN',
      name: SYSTEM_ROLES.find((r) => r.key === 'SUPER_ADMIN')?.name ?? 'Platform Admin',
      description: 'Operates the HackFlow platform', isSystem: true, priority: 100,
    },
    institution: undefined,
  },
  platformUser('plat-mod-001', 'Maya Moderator', 'moderator@hackflow.com', 'PLATFORM_MODERATOR'),
  platformUser('plat-rev-001', 'Ravi Reviewer', 'reviewer@hackflow.com', 'EVENT_REVIEWER'),
  platformUser('plat-sup-001', 'Sam Support', 'support@hackflow.com', 'SUPPORT_AGENT'),
  platformUser('plat-sec-001', 'Sana Security', 'security@hackflow.com', 'SECURITY_ANALYST'),
  // Organization-tier test accounts (Default College). Login by email; password ignored in mock.
  orgUser('org-hod-001', 'Dr. Nita Rao', 'hod@hackflow.com', 'INSTITUTION_HOD', 'ADMIN'),
  orgUser('org-coord-001', 'Carlos Coord', 'coordinator@hackflow.com', 'COORDINATOR', 'ORGANIZER'),
  orgUser('org-staff-001', 'Sofia Staff', 'staff@hackflow.com', 'STAFF', 'ORGANIZER'),
  {
    id: 'user-1', name: 'Alex Johnson', email: 'alex@example.com', role: 'PARTICIPANT',
    isVerified: true, bio: 'Full-stack developer passionate about AI/ML.', skills: ['React', 'TypeScript', 'Python', 'TensorFlow'],
    college: 'MIT', avatarUrl: undefined, createdAt: '2025-01-15T00:00:00Z', updatedAt: '2025-01-15T00:00:00Z',
  },
  {
    id: 'user-2', name: 'Sarah Chen', email: 'sarah@example.com', role: 'ORGANIZER',
    isVerified: true, bio: 'Hackathon organizer and community builder.', skills: ['Project Management', 'Marketing'],
    company: 'TechCorp', avatarUrl: undefined, createdAt: '2025-01-10T00:00:00Z', updatedAt: '2025-01-10T00:00:00Z',
  },
  {
    id: 'user-3', name: 'Marcus Williams', email: 'marcus@example.com', role: 'JUDGE',
    isVerified: true, bio: 'Senior engineer at Google, 10+ years experience.', skills: ['System Design', 'Cloud Architecture'],
    company: 'Google', avatarUrl: undefined, createdAt: '2025-01-12T00:00:00Z', updatedAt: '2025-01-12T00:00:00Z',
  },
  {
    id: 'user-4', name: 'Admin User', email: 'admin@hackflow.com', role: 'ADMIN',
    isVerified: true, bio: 'Platform administrator.', skills: [],
    avatarUrl: undefined, createdAt: '2024-12-01T00:00:00Z', updatedAt: '2024-12-01T00:00:00Z',
  },
  {
    id: 'dev-user-001', name: 'Dev Admin', email: 'dev@hackflow.com', role: 'ADMIN',
    isVerified: true, bio: 'Development admin user.', skills: [],
    avatarUrl: undefined, createdAt: '2024-12-01T00:00:00Z', updatedAt: '2024-12-01T00:00:00Z',
  },
  {
    id: 'user-5', name: 'Priya Patel', email: 'priya@example.com', role: 'PARTICIPANT',
    isVerified: true, bio: 'Mobile developer specializing in React Native.', skills: ['React Native', 'Flutter', 'Figma'],
    college: 'Stanford', avatarUrl: undefined, createdAt: '2025-02-01T00:00:00Z', updatedAt: '2025-02-01T00:00:00Z',
  },
];

export const mockHackathons: Hackathon[] = [
  {
    id: 'hack-1',
    title: 'AI Innovation Challenge 2025',
    description: 'Build the next generation of AI-powered tools that solve real-world problems. From healthcare to education, we want to see how you leverage AI to make an impact.',
    theme: 'Artificial Intelligence',
    rules: '1. Teams of 1-4 members.\n2. All code must be written during the hackathon.\n3. Use of pre-trained models is allowed.\n4. Final submission must include a working demo.\n5. Judging criteria: Innovation, Technical Complexity, UI/UX, Scalability, Presentation.',
    startDate: '2025-07-01T00:00:00Z',
    endDate: '2025-07-07T23:59:59Z',
    submissionDeadline: '2025-07-07T18:00:00Z',
    registrationDeadline: '2025-06-28T23:59:59Z',
    prizePool: '$10,000',
    maxTeamSize: 4,
    minTeamSize: 1,
    status: 'ACTIVE',
    type: 'AI_COMPETITION',
    typeKey: 'AI_COMPETITION',
    visibility: 'PUBLIC',
    mode: 'ONLINE',
    tags: ['ai', 'ml', 'python', 'tensorflow'],
    difficultyLevel: 'INTERMEDIATE',
    maxParticipants: 200,
    maxTeams: 50,
    requireApproval: false,
    allowSoloTeams: true,
    organizerId: 'user-2',
    organizer: { id: 'user-2', name: 'Sarah Chen', avatarUrl: undefined },
    prizes: [
      { id: 'p1', rank: 1, title: 'First Place', description: 'Cash prize + mentorship', amount: '$5,000', hackathonId: 'hack-1' },
      { id: 'p2', rank: 2, title: 'Runner Up', description: 'Cash prize', amount: '$3,000', hackathonId: 'hack-1' },
      { id: 'p3', rank: 3, title: 'Third Place', description: 'Cash prize', amount: '$2,000', hackathonId: 'hack-1' },
    ],
    teamCount: 42,
    submissionCount: 38,
    registeredCount: 168,
    createdAt: '2025-06-01T00:00:00Z',
    updatedAt: '2025-06-15T00:00:00Z',
  },
  {
    id: 'hack-2',
    title: 'GreenTech Hackathon',
    description: 'Create sustainable technology solutions to address climate change. Projects should focus on renewable energy, carbon tracking, or environmental monitoring.',
    theme: 'Sustainability & Climate',
    rules: '1. Teams of 2-5 members.\n2. Solutions must address a climate-related problem.\n3. Must include a sustainability impact assessment.\n4. Open source projects preferred.',
    startDate: '2025-08-15T00:00:00Z',
    endDate: '2025-08-17T23:59:59Z',
    submissionDeadline: '2025-08-17T20:00:00Z',
    registrationDeadline: '2025-08-10T23:59:59Z',
    prizePool: '$15,000',
    maxTeamSize: 5,
    minTeamSize: 2,
    status: 'PUBLISHED',
    type: 'STANDARD_HACKATHON',
    typeKey: 'STANDARD_HACKATHON',
    visibility: 'PUBLIC',
    mode: 'HYBRID',
    location: 'San Francisco, CA',
    tags: ['climate', 'sustainability', 'iot', 'energy'],
    difficultyLevel: 'MIXED',
    maxParticipants: 150,
    maxTeams: 30,
    requireApproval: true,
    allowSoloTeams: false,
    organizerId: 'user-2',
    organizer: { id: 'user-2', name: 'Sarah Chen', avatarUrl: undefined },
    prizes: [
      { id: 'p4', rank: 1, title: 'Grand Prize', amount: '$8,000', hackathonId: 'hack-2' },
      { id: 'p5', rank: 2, title: 'Runner Up', amount: '$4,000', hackathonId: 'hack-2' },
      { id: 'p6', rank: 3, title: 'Best Impact', amount: '$3,000', hackathonId: 'hack-2' },
    ],
    teamCount: 18,
    submissionCount: 0,
    registeredCount: 72,
    createdAt: '2025-07-01T00:00:00Z',
    updatedAt: '2025-07-01T00:00:00Z',
  },
  {
    id: 'hack-3',
    title: 'HealthTech Sprint',
    description: 'Reimagine healthcare delivery with technology. Build solutions for patient engagement, clinical workflows, or mental health support.',
    theme: 'Healthcare',
    rules: '1. Teams of 1-3 members.\n2. Must be HIPAA-compliant if handling real patient data.\n3. Demo must show a working prototype.',
    startDate: '2025-06-01T00:00:00Z',
    endDate: '2025-06-03T23:59:59Z',
    submissionDeadline: '2025-06-03T20:00:00Z',
    prizePool: '$5,000',
    maxTeamSize: 3,
    minTeamSize: 1,
    status: 'COMPLETED',
    type: 'STANDARD_HACKATHON',
    typeKey: 'STANDARD_HACKATHON',
    visibility: 'PUBLIC',
    mode: 'ONLINE',
    tags: ['healthcare', 'hipaa', 'mobile'],
    difficultyLevel: 'ADVANCED',
    requireApproval: false,
    allowSoloTeams: true,
    organizerId: 'user-2',
    organizer: { id: 'user-2', name: 'Sarah Chen', avatarUrl: undefined },
    prizes: [
      { id: 'p7', rank: 1, title: 'Winner', amount: '$3,000', hackathonId: 'hack-3' },
      { id: 'p8', rank: 2, title: 'Runner Up', amount: '$2,000', hackathonId: 'hack-3' },
    ],
    teamCount: 25,
    submissionCount: 22,
    registeredCount: 75,
    createdAt: '2025-05-01T00:00:00Z',
    updatedAt: '2025-06-04T00:00:00Z',
  },
  {
    id: 'hack-4',
    title: 'CyberSec CTF — Capture the Flag 2025',
    description: 'Test your offensive security skills in our 48-hour CTF competition. Tackle web exploitation, cryptography, reverse engineering, forensics, and pwn challenges. Beginner-friendly tracks available alongside expert-level puzzles.',
    theme: 'Cybersecurity',
    rules: '1. Solo or teams up to 4.\n2. No sharing flags between teams.\n3. No automated scanning tools that DoS the infrastructure.\n4. Write-ups required for finals.\n5. Be respectful — no harassment.',
    startDate: '2025-09-20T00:00:00Z',
    endDate: '2025-09-22T23:59:59Z',
    submissionDeadline: '2025-09-22T23:59:59Z',
    registrationDeadline: '2025-09-19T23:59:59Z',
    prizePool: '$8,000',
    maxTeamSize: 4,
    minTeamSize: 1,
    status: 'PUBLISHED',
    type: 'CTF',
    typeKey: 'CTF',
    visibility: 'PUBLIC',
    mode: 'ONLINE',
    tags: ['cybersecurity', 'ctf', 'pentest', 'crypto', 'reverse'],
    difficultyLevel: 'MIXED',
    maxParticipants: 500,
    maxTeams: 200,
    requireApproval: false,
    allowSoloTeams: true,
    organizerId: 'user-2',
    organizer: { id: 'user-2', name: 'Sarah Chen', avatarUrl: undefined },
    prizes: [
      { id: 'p9', rank: 1, title: 'CTF Champion', description: 'Cash + Black Hat ticket', amount: '$4,000', hackathonId: 'hack-4' },
      { id: 'p10', rank: 2, title: 'Runner Up', amount: '$2,500', hackathonId: 'hack-4' },
      { id: 'p11', rank: 3, title: 'Third Place', amount: '$1,500', hackathonId: 'hack-4' },
    ],
    teamCount: 87,
    submissionCount: 0,
    registeredCount: 312,
    createdAt: '2025-08-15T00:00:00Z',
    updatedAt: '2025-08-20T00:00:00Z',
  },
];

export const mockChallenges: Challenge[] = [
  {
    id: 'ch-1', hackathonId: 'hack-4', title: 'SQL Wonderland',
    description: 'Login bypass on our test e-commerce site. Find the flag in the admin panel.\n\nTarget: https://challenges.hackflow.dev/sql-wonderland',
    category: 'WEB', difficulty: 'EASY', basePoints: 100, currentPoints: 85,
    flagFormat: 'HACKFLOW{...}', attachmentUrls: [], isReleased: true,
    releasedAt: '2025-09-20T00:00:00Z', authorId: 'user-2',
    author: { id: 'user-2', name: 'Sarah Chen' },
    solveCount: 23, solvedByMyTeam: false,
    createdAt: '2025-09-01T00:00:00Z', updatedAt: '2025-09-20T00:00:00Z',
  },
  {
    id: 'ch-2', hackathonId: 'hack-4', title: 'RSA Roulette',
    description: 'We encrypted the flag with RSA but used a small e. Can you crack it?',
    category: 'CRYPTO', difficulty: 'MEDIUM', basePoints: 200, currentPoints: 180,
    flagFormat: 'HACKFLOW{...}', attachmentUrls: ['https://files.hackflow.dev/rsa-challenge.zip'],
    isReleased: true, releasedAt: '2025-09-20T00:00:00Z', authorId: 'user-2',
    author: { id: 'user-2', name: 'Sarah Chen' },
    solveCount: 8, solvedByMyTeam: false,
    createdAt: '2025-09-01T00:00:00Z', updatedAt: '2025-09-20T00:00:00Z',
  },
  {
    id: 'ch-3', hackathonId: 'hack-4', title: 'Binary Bandit',
    description: 'Reverse engineer this stripped ELF binary to recover the embedded flag.',
    category: 'REVERSE_ENG', difficulty: 'HARD', basePoints: 400, currentPoints: 380,
    flagFormat: 'HACKFLOW{...}', attachmentUrls: ['https://files.hackflow.dev/bandit'],
    isReleased: true, releasedAt: '2025-09-20T00:00:00Z', authorId: 'user-2',
    author: { id: 'user-2', name: 'Sarah Chen' },
    solveCount: 2, solvedByMyTeam: false,
    createdAt: '2025-09-01T00:00:00Z', updatedAt: '2025-09-20T00:00:00Z',
  },
  {
    id: 'ch-4', hackathonId: 'hack-4', title: 'Memory Lane',
    description: 'Analyze the provided memory dump and find the suspect process. Recover the flag from its memory.',
    category: 'FORENSICS', difficulty: 'MEDIUM', basePoints: 250, currentPoints: 240,
    flagFormat: 'HACKFLOW{...}', attachmentUrls: ['https://files.hackflow.dev/memory.dmp'],
    isReleased: true, releasedAt: '2025-09-20T00:00:00Z', authorId: 'user-2',
    author: { id: 'user-2', name: 'Sarah Chen' },
    solveCount: 4, solvedByMyTeam: false,
    createdAt: '2025-09-01T00:00:00Z', updatedAt: '2025-09-20T00:00:00Z',
  },
  {
    id: 'ch-5', hackathonId: 'hack-4', title: 'Stack Smash 101',
    description: 'Classic buffer overflow. Get a shell on the remote service.',
    category: 'PWN', difficulty: 'INSANE', basePoints: 500, currentPoints: 500,
    flagFormat: 'HACKFLOW{...}', attachmentUrls: ['https://files.hackflow.dev/pwn-bin'],
    isReleased: false, scheduledRelease: '2025-09-21T12:00:00Z', authorId: 'user-2',
    author: { id: 'user-2', name: 'Sarah Chen' },
    solveCount: 0, solvedByMyTeam: false,
    createdAt: '2025-09-01T00:00:00Z', updatedAt: '2025-09-01T00:00:00Z',
  },
];

export const mockTeamMembers: TeamMember[] = [
  {
    id: 'tm-1', teamId: 'team-1', userId: 'user-1',
    user: { id: 'user-1', name: 'Alex Johnson', email: 'alex@example.com', avatarUrl: undefined, skills: ['React', 'TypeScript'] },
    isLeader: true, joinedAt: '2025-07-01T10:00:00Z',
  },
  {
    id: 'tm-2', teamId: 'team-1', userId: 'user-5',
    user: { id: 'user-5', name: 'Priya Patel', email: 'priya@example.com', avatarUrl: undefined, skills: ['React Native', 'Figma'] },
    isLeader: false, joinedAt: '2025-07-01T12:00:00Z',
  },
];

export const mockTeam: Team = {
  id: 'team-1',
  name: 'Neural Ninjas',
  hackathonId: 'hack-1',
  hackathon: { id: 'hack-1', title: 'AI Innovation Challenge 2025', status: 'ACTIVE', submissionDeadline: '2025-07-07T18:00:00Z' },
  leaderId: 'user-1',
  isComplete: false,
  members: mockTeamMembers,
  invites: [
    {
      id: 'inv-1', teamId: 'team-1', senderId: 'user-1', receiverId: 'user-x',
      receiver: { id: 'user-x', name: 'Jamie Lee', email: 'jamie@example.com' },
      status: 'PENDING', token: 'tok_abc123', expiresAt: '2025-07-04T00:00:00Z', createdAt: '2025-07-01T14:00:00Z',
    },
  ],
  submissionId: 'sub-1',
  createdAt: '2025-07-01T10:00:00Z',
  updatedAt: '2025-07-01T12:00:00Z',
};

export const mockSubmission: Submission = {
  id: 'sub-1',
  teamId: 'team-1',
  team: { id: 'team-1', name: 'Neural Ninjas' },
  projectTitle: 'MediAssist AI',
  description: 'An AI-powered medical diagnosis assistant that helps doctors quickly analyze symptoms and suggest potential diagnoses using NLP and medical knowledge graphs. The system integrates with existing EHR systems and provides real-time decision support.',
  githubLink: 'https://github.com/neural-ninjas/medi-assist',
  demoVideoUrl: 'https://youtu.be/dQw4w9WgXcQ',
  techStack: ['React', 'Python', 'FastAPI', 'OpenAI GPT-4', 'PostgreSQL', 'Docker'],
  isLocked: false,
  isDraft: false,
  submittedAt: '2025-07-05T16:30:00Z',
  files: [
    { id: 'f1', submissionId: 'sub-1', fileUrl: '/files/presentation.pdf', fileType: 'PDF', fileName: 'MediAssist-Presentation.pdf', fileSize: 2_450_000, uploadedAt: '2025-07-05T16:25:00Z' },
  ],
  createdAt: '2025-07-02T09:00:00Z',
  updatedAt: '2025-07-05T16:30:00Z',
};

export const mockScores: Score[] = [
  {
    id: 'score-1', judgeId: 'judge-1', submissionId: 'sub-1',
    judge: { id: 'user-3', name: 'Marcus Williams' },
    innovation: 9, technicalComplexity: 8, uiUx: 7, scalability: 8, presentation: 9, total: 41,
    createdAt: '2025-07-08T10:00:00Z', updatedAt: '2025-07-08T10:00:00Z',
  },
];

// ─── Admin: multi-team roster ──────────────────────────────────────────────────

export const mockSubmissions: Submission[] = [
  mockSubmission, // sub-1  Neural Ninjas
  {
    id: 'sub-2', teamId: 'team-2', team: { id: 'team-2', name: 'Code Storm' },
    projectTitle: 'ClimateTrack Pro',
    description: 'Real-time climate monitoring platform using ML forecasting to predict environmental changes. Aggregates satellite data, IoT sensor feeds, and historical records to generate actionable insights for policy makers and researchers.',
    githubLink: 'https://github.com/code-storm/climatetrack',
    demoVideoUrl: undefined,
    techStack: ['Next.js', 'FastAPI', 'TensorFlow', 'PostgreSQL', 'Redis'],
    isLocked: false, isDraft: false, submittedAt: '2025-07-06T14:00:00Z', files: [],
    createdAt: '2025-07-02T10:00:00Z', updatedAt: '2025-07-06T14:00:00Z',
  },
  {
    id: 'sub-3', teamId: 'team-3', team: { id: 'team-3', name: 'Pixel Pirates' },
    projectTitle: 'EduBot 3000',
    description: 'Personalized AI tutor for K-12 students that adapts lesson difficulty in real time. Uses NLP to evaluate student responses and generate follow-up questions, reducing learning gaps by 40% in pilot studies.',
    githubLink: 'https://github.com/pixel-pirates/edubot',
    demoVideoUrl: 'https://youtu.be/dQw4w9WgXcQ',
    techStack: ['Vue 3', 'Node.js', 'OpenAI API', 'MongoDB', 'Tailwind'],
    isLocked: true, isDraft: false, submittedAt: '2025-07-07T10:00:00Z', files: [],
    createdAt: '2025-07-03T11:00:00Z', updatedAt: '2025-07-07T10:00:00Z',
  },
];

export const mockAdminTeams = [
  // team-1  Neural Ninjas — reuse existing mockTeam, mark APPROVED
  { ...mockTeam, registrationStatus: 'APPROVED' as const },

  // team-2  Code Storm — 3 members, hack-1
  {
    id: 'team-2', name: 'Code Storm', hackathonId: 'hack-1',
    hackathon: { id: 'hack-1', title: 'AI Innovation Challenge 2025', status: 'ACTIVE' as const, submissionDeadline: '2025-07-07T18:00:00Z' },
    leaderId: 'user-2', isComplete: true, isOpen: false,
    members: [
      { id: 'tm-3', teamId: 'team-2', userId: 'user-2', isLeader: true, joinedAt: '2025-07-01T10:00:00Z',
        user: { id: 'user-2', name: 'Sarah Chen', email: 'sarah@example.com', avatarUrl: undefined, skills: ['Python', 'ML', 'FastAPI'] } },
      { id: 'tm-4', teamId: 'team-2', userId: 'user-3', isLeader: false, joinedAt: '2025-07-01T11:00:00Z',
        user: { id: 'user-3', name: 'Marcus Williams', email: 'marcus@example.com', avatarUrl: undefined, skills: ['DevOps', 'Go', 'Kubernetes'] } },
      { id: 'tm-5', teamId: 'team-2', userId: 'user-4', isLeader: false, joinedAt: '2025-07-02T09:00:00Z',
        user: { id: 'user-4', name: 'Emily Rodriguez', email: 'emily@example.com', avatarUrl: undefined, skills: ['Data Science', 'Pandas', 'Jupyter'] } },
    ],
    submissionId: 'sub-2', invites: [],
    registrationStatus: 'APPROVED' as const,
    createdAt: '2025-07-01T10:00:00Z', updatedAt: '2025-07-02T09:00:00Z',
  },

  // team-3  Pixel Pirates — 1 member, open, hack-1
  {
    id: 'team-3', name: 'Pixel Pirates', hackathonId: 'hack-1',
    hackathon: { id: 'hack-1', title: 'AI Innovation Challenge 2025', status: 'ACTIVE' as const, submissionDeadline: '2025-07-07T18:00:00Z' },
    leaderId: 'user-5', isComplete: false, isOpen: true,
    members: [
      { id: 'tm-6', teamId: 'team-3', userId: 'user-5', isLeader: true, joinedAt: '2025-07-01T08:00:00Z',
        user: { id: 'user-5', name: 'Priya Patel', email: 'priya@example.com', avatarUrl: undefined, skills: ['Figma', 'React Native', 'UX Research'] } },
    ],
    submissionId: 'sub-3', invites: [],
    registrationStatus: 'APPROVED' as const,
    createdAt: '2025-07-01T08:00:00Z', updatedAt: '2025-07-01T08:00:00Z',
  },

  // team-4  DataRiders — 2 members, no submission, hack-4, PENDING
  {
    id: 'team-4', name: 'DataRiders', hackathonId: 'hack-4',
    hackathon: { id: 'hack-4', title: 'CyberSec CTF 2025', status: 'PUBLISHED' as const, submissionDeadline: '2025-09-23T23:59:00Z' },
    leaderId: 'user-6', isComplete: true, isOpen: false,
    members: [
      { id: 'tm-7', teamId: 'team-4', userId: 'user-6', isLeader: true, joinedAt: '2025-09-10T10:00:00Z',
        user: { id: 'user-6', name: 'James Okafor', email: 'james@example.com', avatarUrl: undefined, skills: ['Reverse Engineering', 'C', 'Assembly'] } },
      { id: 'tm-8', teamId: 'team-4', userId: 'user-7', isLeader: false, joinedAt: '2025-09-10T12:00:00Z',
        user: { id: 'user-7', name: 'Yuki Tanaka', email: 'yuki@example.com', avatarUrl: undefined, skills: ['Web Security', 'BurpSuite', 'OSINT'] } },
    ],
    submissionId: undefined, invites: [],
    registrationStatus: 'PENDING' as const,
    createdAt: '2025-09-10T10:00:00Z', updatedAt: '2025-09-10T12:00:00Z',
  },

  // team-5  Byte Blasters — 1 member, open, hack-4, WAITLISTED
  {
    id: 'team-5', name: 'Byte Blasters', hackathonId: 'hack-4',
    hackathon: { id: 'hack-4', title: 'CyberSec CTF 2025', status: 'PUBLISHED' as const, submissionDeadline: '2025-09-23T23:59:00Z' },
    leaderId: 'user-8', isComplete: false, isOpen: true,
    members: [
      { id: 'tm-9', teamId: 'team-5', userId: 'user-8', isLeader: true, joinedAt: '2025-09-12T09:00:00Z',
        user: { id: 'user-8', name: 'Sofia Larsson', email: 'sofia@example.com', avatarUrl: undefined, skills: ['Cryptography', 'Pwn', 'CTF'] } },
    ],
    submissionId: undefined, invites: [],
    registrationStatus: 'WAITLISTED' as const,
    createdAt: '2025-09-12T09:00:00Z', updatedAt: '2025-09-12T09:00:00Z',
  },
];

export const mockFeedbacks: Feedback[] = [
  {
    id: 'fb-1', judgeId: 'judge-1', submissionId: 'sub-1',
    judge: { id: 'user-3', name: 'Marcus Williams', avatarUrl: undefined },
    text: 'Excellent use of AI to solve a real healthcare problem. The integration with EHR systems is particularly impressive. Would recommend improving the UI for non-technical medical staff.',
    createdAt: '2025-07-08T10:05:00Z',
  },
];

export const mockAnnouncements: Announcement[] = [
  {
    id: 'ann-1', hackathonId: 'hack-1',
    title: 'Welcome to AI Innovation Challenge 2025!',
    body: 'We are thrilled to kick off this year\'s hackathon. The theme is Artificial Intelligence and we have amazing prizes. Remember to form your teams by Day 1!',
    isPublished: true, createdAt: '2025-07-01T08:00:00Z', updatedAt: '2025-07-01T08:00:00Z',
  },
  {
    id: 'ann-2', hackathonId: 'hack-1',
    title: 'Midpoint Check-in — 3 Days Left!',
    body: 'We\'re halfway through the hackathon! Don\'t forget to submit your draft submissions. Mentors are available for office hours today from 2-5 PM.',
    isPublished: true, createdAt: '2025-07-04T09:00:00Z', updatedAt: '2025-07-04T09:00:00Z',
  },
];

export const mockNotifications: Notification[] = [
  { id: 'n1', userId: 'user-1', type: 'TEAM_INVITE', message: 'Jamie Lee invited you to join "Code Wizards"', isRead: false, metadata: { teamId: 'team-x', inviteId: 'inv-x' }, createdAt: '2025-07-03T14:00:00Z' },
  { id: 'n2', userId: 'user-1', type: 'SUBMISSION_CONFIRMED', message: 'Your submission "MediAssist AI" has been confirmed', isRead: false, metadata: { submissionId: 'sub-1' }, createdAt: '2025-07-05T16:31:00Z' },
  { id: 'n3', userId: 'user-1', type: 'ANNOUNCEMENT', message: 'New announcement from AI Innovation Challenge: Midpoint Check-in — 3 Days Left!', isRead: true, metadata: { hackathonId: 'hack-1' }, createdAt: '2025-07-04T09:01:00Z' },
];

export const mockLeaderboard: LeaderboardEntry[] = [
  { rank: 1, totalScore: 41, judgeCount: 2, submission: { id: 'sub-1', projectTitle: 'MediAssist AI', techStack: ['React', 'Python'], team: { id: 'team-1', name: 'Neural Ninjas' } } },
  { rank: 2, totalScore: 38, judgeCount: 2, submission: { id: 'sub-2', projectTitle: 'ClimateTrack Pro', techStack: ['Next.js', 'FastAPI'], team: { id: 'team-2', name: 'Code Storm' } } },
  { rank: 3, totalScore: 36, judgeCount: 2, submission: { id: 'sub-3', projectTitle: 'EduBot 3000', techStack: ['Vue', 'Node.js'], team: { id: 'team-3', name: 'Pixel Pirates' } } },
  { rank: 4, totalScore: 34, judgeCount: 2, submission: { id: 'sub-4', projectTitle: 'SupplyChain AI', techStack: ['Angular', 'Go'], team: { id: 'team-4', name: 'DataRiders' } } },
  { rank: 5, totalScore: 32, judgeCount: 2, submission: { id: 'sub-5', projectTitle: 'AgriSense', techStack: ['Django', 'React'], team: { id: 'team-5', name: 'Byte Blasters' } } },
];

export const mockJudges: Judge[] = [
  { id: 'judge-1', userId: 'user-3', user: { id: 'user-3', name: 'Marcus Williams', email: 'marcus@example.com', avatarUrl: undefined }, hackathonId: 'hack-1', hackathon: { id: 'hack-1', title: 'AI Innovation Challenge 2025' }, assignedAt: '2025-06-28T00:00:00Z', scoredCount: 5, totalCount: 10 },
];

// ─── Org onboarding mock data ─────────────────────────────────────

export const mockOrganizations: Organization[] = [
  { id: 'inst-default', name: 'Default College', slug: 'default', type: 'COLLEGE', status: 'ACTIVE', domain: '@hackflow.com', hodUserId: 'dev-user-001', hodName: 'Dev Admin', userCount: 1247, eventCount: 28, verified: true, trustScore: 92, createdAt: '2024-12-01T00:00:00Z' },
  { id: 'inst-mit', name: 'MIT', slug: 'mit', type: 'UNIVERSITY', status: 'ACTIVE', domain: '@mit.edu', hodName: 'Dr. Lin', userCount: 540, eventCount: 12, verified: true, trustScore: 88, createdAt: '2025-02-10T00:00:00Z' },
  { id: 'inst-acme', name: 'Acme Corp', slug: 'acme-corp', type: 'COMPANY', status: 'SUSPENDED', domain: '@acme.io', hodName: 'R. Daniels', userCount: 88, eventCount: 3, verified: false, trustScore: 34, createdAt: '2025-03-05T00:00:00Z' },
];

export const mockOrganizationRequests: OrganizationRequest[] = [
  {
    id: 'req-1', orgName: 'Stanford Cyber Club', orgType: 'UNIVERSITY',
    contactName: 'Priya Sharma', contactEmail: 'priya@stanford.edu',
    website: 'https://cyber.stanford.edu', expectedUsers: 300,
    message: 'We run quarterly CTFs and want a dedicated platform for our 300+ members.',
    status: 'PENDING', createdAt: '2025-05-18T09:12:00Z',
  },
  {
    id: 'req-2', orgName: 'NIT Trichy CSE', orgType: 'COLLEGE',
    contactName: 'Arjun Mehta', contactEmail: 'arjun@nitt.edu',
    expectedUsers: 800,
    message: 'Department-wide hackathons and coding sprints for our CSE wing.',
    status: 'PENDING', createdAt: '2025-05-20T14:40:00Z',
  },
  {
    id: 'req-3', orgName: 'Acme Corp', orgType: 'COMPANY',
    contactName: 'R. Daniels', contactEmail: 'daniels@acme.io', expectedUsers: 90,
    message: 'Internal innovation jams for our engineering org.',
    status: 'APPROVED', reviewedById: 'owner-001', reviewedAt: '2025-03-05T00:00:00Z',
    createdInstitutionId: 'inst-acme', createdAt: '2025-03-01T00:00:00Z',
  },
];
