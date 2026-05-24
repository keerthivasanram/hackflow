/**
 * Seed local MongoDB with demo data so the UI works immediately.
 * Run: npm run seed   (wipes & re-inserts the collections below)
 *
 * All demo accounts share the password: password123
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { connectDB, mongoose } = require('../config/db');
const {
  User, Institution, Hackathon, Team, Submission, Score, Judge, Registration, OrganizationMembership,
} = require('../models');

async function seed() {
  await connectDB();
  const pw = await bcrypt.hash('password123', 12);

  // Wipe demo collections
  await Promise.all([
    User.deleteMany({}), Institution.deleteMany({}), Hackathon.deleteMany({}),
    Team.deleteMany({}), Submission.deleteMany({}), Score.deleteMany({}),
    Judge.deleteMany({}), Registration.deleteMany({}), OrganizationMembership.deleteMany({}),
  ]);

  // Institution
  await Institution.create({ _id: 'inst-default', name: 'Default College', slug: 'default', type: 'COLLEGE', domain: '@hackflow.com' });

  // Users
  await User.create([
    { _id: 'user-owner', name: 'Platform Owner', email: 'owner@hackflow.com', password: pw, role: 'ADMIN', roleKey: 'SUPER_ADMIN', isVerified: true },
    { _id: 'user-hod', name: 'Dr. Nita Rao', email: 'admin@hackflow.com', password: pw, role: 'ADMIN', isVerified: true, institutionId: 'inst-default', institutionName: 'Default College' },
    { _id: 'user-1', name: 'Alex Johnson', email: 'alex@hackflow.com', password: pw, role: 'PARTICIPANT', isVerified: true, institutionId: 'inst-default', skills: ['React', 'Node'] },
    { _id: 'user-2', name: 'Sarah Chen', email: 'sarah@hackflow.com', password: pw, role: 'PARTICIPANT', isVerified: true, institutionId: 'inst-default', skills: ['Python', 'ML'] },
    { _id: 'user-judge', name: 'Marcus Williams', email: 'judge@hackflow.com', password: pw, role: 'JUDGE', isVerified: true, institutionId: 'inst-default' },
  ]);

  // Events
  const prizes = [
    { id: 'prize-1', rank: 1, title: '1st Place', amount: '₹50,000', hackathonId: 'hack-1' },
    { id: 'prize-2', rank: 2, title: '2nd Place', amount: '₹25,000', hackathonId: 'hack-1' },
    { id: 'prize-3', rank: 3, title: '3rd Place', amount: '₹10,000', hackathonId: 'hack-1' },
  ];
  await Hackathon.create([
    {
      _id: 'hack-1', title: 'AI Innovation Challenge 2025',
      description: 'Build the next generation of AI-powered tools.',
      theme: 'Artificial Intelligence', status: 'JUDGING', type: 'HACKATHON', accessMode: 'PUBLIC',
      organizerId: 'user-hod', institutionId: 'inst-default', institutionName: 'Default College',
      startDate: new Date('2025-07-01'), endDate: new Date('2025-07-07'),
      submissionDeadline: new Date('2025-07-06'), prizePool: '₹85,000', prizes,
      maxTeamSize: 4, minTeamSize: 1, tags: ['AI', 'ML'],
      teamCount: 3, submissionCount: 3, registeredCount: 8,
    },
    {
      _id: 'hack-org', title: 'Internal CodeSprint (Org Only)',
      description: 'Private sprint for Default College students.',
      theme: 'Web', status: 'ACTIVE', type: 'HACKATHON', accessMode: 'ORG_MEMBERS_ONLY',
      organizerId: 'user-hod', institutionId: 'inst-default', institutionName: 'Default College',
      startDate: new Date('2025-08-01'), endDate: new Date('2025-08-03'),
      submissionDeadline: new Date('2025-08-03'), maxTeamSize: 3, minTeamSize: 1, tags: ['Web'],
    },
  ]);

  // Teams
  await Team.create([
    { _id: 'team-1', name: 'Neural Ninjas', hackathonId: 'hack-1', leaderId: 'user-1', isComplete: true, submissionId: 'sub-1', registrationStatus: 'APPROVED', members: [{ id: 'tm-1', userId: 'user-1', isLeader: true }] },
    { _id: 'team-2', name: 'Code Storm', hackathonId: 'hack-1', leaderId: 'user-2', isComplete: true, submissionId: 'sub-2', registrationStatus: 'APPROVED', members: [{ id: 'tm-2', userId: 'user-2', isLeader: true }] },
    { _id: 'team-3', name: 'Pixel Pirates', hackathonId: 'hack-1', leaderId: 'user-2', isComplete: true, submissionId: 'sub-3', registrationStatus: 'APPROVED', members: [] },
  ]);

  // Submissions (finalized)
  await Submission.create([
    { _id: 'sub-1', teamId: 'team-1', team: { id: 'team-1', name: 'Neural Ninjas' }, hackathonId: 'hack-1', projectTitle: 'MediAssist AI', description: 'AI-powered medical diagnosis assistant.', githubLink: 'https://github.com/neural-ninjas/medi-assist', demoVideoUrl: 'https://youtu.be/dQw4w9WgXcQ', techStack: ['React', 'Python', 'FastAPI'], isDraft: false, isLocked: false, submittedAt: new Date('2025-07-05') },
    { _id: 'sub-2', teamId: 'team-2', team: { id: 'team-2', name: 'Code Storm' }, hackathonId: 'hack-1', projectTitle: 'ClimateTrack Pro', description: 'Real-time climate monitoring platform.', githubLink: 'https://github.com/code-storm/climatetrack', techStack: ['Next.js', 'FastAPI'], isDraft: false, isLocked: false, submittedAt: new Date('2025-07-06') },
    { _id: 'sub-3', teamId: 'team-3', team: { id: 'team-3', name: 'Pixel Pirates' }, hackathonId: 'hack-1', projectTitle: 'EduBot 3000', description: 'Personalized AI tutor for K-12.', githubLink: 'https://github.com/pixel-pirates/edubot', techStack: ['Vue', 'Node.js'], isDraft: false, isLocked: false, submittedAt: new Date('2025-07-07') },
  ]);

  // One existing score (so the leaderboard shows real data)
  await Score.create({ _id: 'score-1', judgeId: 'user-judge', submissionId: 'sub-1', judge: { id: 'user-judge', name: 'Marcus Williams' }, innovation: 9, technicalComplexity: 8, uiUx: 7, scalability: 8, presentation: 9, total: 41 });

  // Judge assignment
  await Judge.create({ _id: 'judge-1', userId: 'user-judge', hackathonId: 'hack-1', hackathon: { id: 'hack-1', title: 'AI Innovation Challenge 2025' }, user: { id: 'user-judge', name: 'Marcus Williams', email: 'judge@hackflow.com' } });

  // Registrations for hack-1 (mix of statuses)
  await Registration.create([
    { _id: 'reg-1', hackathonId: 'hack-1', userId: 'user-1', teamId: 'team-1', status: 'APPROVED', approvedAt: new Date(), user: { id: 'user-1', name: 'Alex Johnson', email: 'alex@hackflow.com' }, team: { id: 'team-1', name: 'Neural Ninjas' } },
    { _id: 'reg-2', hackathonId: 'hack-1', userId: 'user-2', teamId: 'team-2', status: 'PENDING', user: { id: 'user-2', name: 'Sarah Chen', email: 'sarah@hackflow.com' }, team: { id: 'team-2', name: 'Code Storm' } },
  ]);

  // Org memberships (drive People / Recent Members lists)
  const org = { organizationId: 'inst-default', organizationName: 'Default College' };
  await OrganizationMembership.create([
    { ...org, userId: 'user-hod', userName: 'Dr. Nita Rao', userEmail: 'admin@hackflow.com', roleId: 'role-institution_hod', roleKey: 'INSTITUTION_HOD', roleName: 'HOD', scope: 'ORG', status: 'ACTIVE', activatedAt: new Date() },
    { ...org, userId: 'user-judge', userName: 'Marcus Williams', userEmail: 'judge@hackflow.com', roleId: 'role-faculty_judge', roleKey: 'FACULTY_JUDGE', roleName: 'Judge', scope: 'EVENT', status: 'ACTIVE', activatedAt: new Date() },
    { ...org, userId: 'user-1', userName: 'Alex Johnson', userEmail: 'alex@hackflow.com', roleId: 'role-participant', roleKey: 'PARTICIPANT', roleName: 'Participant', scope: 'ORG', status: 'ACTIVE', activatedAt: new Date() },
    { ...org, userId: 'user-2', userName: 'Sarah Chen', userEmail: 'sarah@hackflow.com', roleId: 'role-participant', roleKey: 'PARTICIPANT', roleName: 'Participant', scope: 'ORG', status: 'ACTIVE', activatedAt: new Date() },
  ]);

  console.log('✅ Seed complete. Login with any of:');
  console.log('   owner@hackflow.com / password123 (Platform Owner → /platform-login)');
  console.log('   admin@hackflow.com / password123   (HOD/Admin)');
  console.log('   alex@hackflow.com  / password123   (Participant)');
  console.log('   judge@hackflow.com / password123   (Judge)');
  console.log('   dev@hackflow.com   / dev123456     (Dev bypass)');
  await mongoose.disconnect();
}

seed().catch((err) => { console.error('Seed failed:', err); process.exit(1); });
