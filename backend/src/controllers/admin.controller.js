/**
 * Admin controller — stats, user management, event control, judge assignment,
 * team admin, and role invites. Mongoose-backed.
 */
const crypto = require('crypto');
const config = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const { ApiError } = require('../middleware/errorHandler');
const { sendRoleInviteEmail } = require('../services/email.service');
const {
  User, Hackathon, Submission, Judge, Team, Score, ActivityEntry,
} = require('../models');

const VALID_ROLES = ['PARTICIPANT', 'ORGANIZER', 'JUDGE', 'ADMIN', 'COORDINATOR', 'HOD'];

// POST /api/admin/invite-role
const inviteRole = asyncHandler(async (req, res) => {
  const { email, name, role } = req.body;
  if (!email || !role) throw new ApiError('email and role are required', 400);
  if (!VALID_ROLES.includes(role.toUpperCase())) {
    throw new ApiError(`Invalid role. Must be one of: ${VALID_ROLES.join(', ')}`, 400);
  }
  const token = crypto.randomBytes(32).toString('hex');
  const inviteLink = `${config.clientUrl}/auth/accept-invite?token=${token}&email=${encodeURIComponent(email)}&role=${role.toUpperCase()}`;
  const inviterName = req.user?.name || 'HackFlow Admin';
  await sendRoleInviteEmail({ toEmail: email, toName: name || email.split('@')[0], role: role.toUpperCase(), invitedBy: inviterName, inviteLink });
  return sendSuccess(res, { sentTo: email, role: role.toUpperCase(), invitedBy: inviterName }, `Invite sent to ${email}`);
});

// GET /api/admin/stats
const getStats = asyncHandler(async (_req, res) => {
  const [totalUsers, participantCount, organizerCount, judgeCount, adminCount, totalHackathons, activeHackathons, totalSubmissions, totalJudgeAssignments] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ role: 'PARTICIPANT' }),
    User.countDocuments({ role: 'ORGANIZER' }),
    User.countDocuments({ role: 'JUDGE' }),
    User.countDocuments({ role: 'ADMIN' }),
    Hackathon.countDocuments({}),
    Hackathon.countDocuments({ status: { $in: ['ACTIVE', 'PUBLISHED', 'JUDGING'] } }),
    Submission.countDocuments({}),
    Judge.countDocuments({}),
  ]);
  const recent = await ActivityEntry.find({}).sort({ createdAt: -1 }).limit(4);
  return sendSuccess(res, {
    totalUsers, participantCount, organizerCount, judgeCount, adminCount,
    totalHackathons, activeHackathons, totalSubmissions, totalJudgeAssignments,
    activeJudges: judgeCount,
    recentActivity: recent.map((a) => ({ id: a.id, type: a.targetType, description: a.action, createdAt: a.createdAt })),
  });
});

// GET /api/admin/users
const getUsers = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.search) q.$or = [{ name: { $regex: req.query.search, $options: 'i' } }, { email: { $regex: req.query.search, $options: 'i' } }];
  if (req.query.role && req.query.role !== 'ALL') q.role = req.query.role;
  const data = await User.find(q).sort({ createdAt: -1 });
  return sendSuccess(res, { data: data.map((u) => u.toJSON()), total: data.length, page: 1, pageSize: data.length, hasMore: false });
});

const changeUserRole = asyncHandler(async (req, res) => {
  const u = await User.findByIdAndUpdate(req.params.userId, { role: req.body.role }, { new: true });
  if (!u) throw new ApiError('User not found', 404);
  return sendSuccess(res, u.toJSON());
});

const deleteUser = asyncHandler(async (req, res) => {
  await User.findByIdAndDelete(req.params.userId);
  return sendSuccess(res, {});
});

// GET /api/admin/hackathons
const getAllHackathons = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.search) q.title = { $regex: req.query.search, $options: 'i' };
  if (req.query.status && req.query.status !== 'ALL') q.status = req.query.status;
  const data = await Hackathon.find(q).sort({ createdAt: -1 });
  return sendSuccess(res, { data: data.map((h) => h.toJSON()), total: data.length, page: 1, pageSize: data.length, hasMore: false });
});

// PATCH /api/admin/hackathons/:id/status
const setHackathonStatus = asyncHandler(async (req, res) => {
  const h = await Hackathon.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!h) throw new ApiError('Event not found', 404);
  return sendSuccess(res, h.toJSON());
});

// GET /api/admin/hackathons/:id/submissions
const getSubmissionsAdmin = asyncHandler(async (req, res) => {
  const data = await Submission.find({ hackathonId: req.params.id });
  return sendSuccess(res, data.map((s) => s.toJSON()));
});

const lockSubmission = asyncHandler(async (req, res) => {
  await Submission.findByIdAndUpdate(req.params.id, { isLocked: true });
  return sendSuccess(res, {});
});
const unlockSubmission = asyncHandler(async (req, res) => {
  await Submission.findByIdAndUpdate(req.params.id, { isLocked: false });
  return sendSuccess(res, {});
});

// POST /api/admin/hackathons/:id/judges
const assignJudge = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: (email || '').toLowerCase() });
  const judge = await Judge.create({
    userId: user ? user.id : undefined,
    hackathonId: req.params.id,
    assignedAt: new Date(),
    user: user ? { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl } : { name: email, email },
  });
  return sendSuccess(res, judge.toJSON(), 'Judge assigned', 201);
});

const removeJudge = asyncHandler(async (req, res) => {
  await Judge.findByIdAndDelete(req.params.id);
  return sendSuccess(res, {});
});

const getHackathonJudges = asyncHandler(async (req, res) => {
  const data = await Judge.find({ hackathonId: req.params.id });
  return sendSuccess(res, data.map((j) => j.toJSON()));
});

// GET /api/admin/teams
const getAdminTeams = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.hackathonId) q.hackathonId = req.query.hackathonId;
  const data = await Team.find(q);
  return sendSuccess(res, data.map((t) => ({ ...t.toJSON(), registrationStatus: t.registrationStatus || 'PENDING' })));
});

const getAdminTeamDetail = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.teamId);
  if (!team) throw new ApiError('Team not found', 404);
  const submission = team.submissionId ? await Submission.findById(team.submissionId) : null;
  const scores = submission ? await Score.find({ submissionId: submission.id }) : [];
  return sendSuccess(res, {
    ...team.toJSON(),
    registrationStatus: team.registrationStatus || 'PENDING',
    submission: submission ? submission.toJSON() : undefined,
    scores: scores.map((s) => s.toJSON()),
  });
});

module.exports = {
  inviteRole, getStats, getUsers, changeUserRole, deleteUser,
  getAllHackathons, setHackathonStatus, getSubmissionsAdmin, lockSubmission, unlockSubmission,
  assignJudge, removeJudge, getHackathonJudges, getAdminTeams, getAdminTeamDetail,
};
