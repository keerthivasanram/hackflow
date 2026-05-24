const { Team } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /teams/my?hackathonId=
const getMyTeam = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  const q = { 'members.userId': uid };
  if (req.query.hackathonId) q.hackathonId = req.query.hackathonId;
  let team = await Team.findOne(q).sort({ createdAt: -1 });
  if (!team) {
    const lq = { leaderId: uid };
    if (req.query.hackathonId) lq.hackathonId = req.query.hackathonId;
    team = await Team.findOne(lq).sort({ createdAt: -1 });
  }
  return sendSuccess(res, team ? team.toJSON() : null);
});

const getTeam = asyncHandler(async (req, res) => {
  const team = await Team.findById(req.params.id);
  if (!team) throw new ApiError('Team not found', 404);
  return sendSuccess(res, team.toJSON());
});

const create = asyncHandler(async (req, res) => {
  const { hackathonId, name } = req.body;
  if (!name || !hackathonId) throw new ApiError('Team name and hackathonId required', 400);
  const u = req.user;
  const team = await Team.create({
    name, hackathonId, leaderId: u.id, isComplete: false, isOpen: true,
    members: [{ id: `tm-${Date.now()}`, teamId: undefined, userId: u.id, isLeader: true, joinedAt: new Date(), user: { id: u.id, name: u.name, email: u.email } }],
  });
  return sendSuccess(res, team.toJSON(), 'Team created', 201);
});

// PATCH /teams/:id — submission link / general patch
const patch = asyncHandler(async (req, res) => {
  const allowed = {};
  for (const k of ['submissionId', 'name', 'isOpen', 'isComplete', 'lookingForSkills']) {
    if (k in req.body) allowed[k] = req.body[k];
  }
  const team = await Team.findByIdAndUpdate(req.params.id, allowed, { new: true });
  if (!team) throw new ApiError('Team not found', 404);
  return sendSuccess(res, team.toJSON());
});

const leave = asyncHandler(async (req, res) => {
  const uid = req.user.id;
  await Team.findByIdAndUpdate(req.params.id, { $pull: { members: { userId: uid } } });
  return sendSuccess(res, {});
});

const removeMember = asyncHandler(async (req, res) => {
  await Team.findByIdAndUpdate(req.params.id, { $pull: { members: { userId: req.params.userId } } });
  return sendSuccess(res, {});
});

module.exports = { getMyTeam, getTeam, create, patch, leave, removeMember };
