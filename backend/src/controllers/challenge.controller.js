const { Challenge, Team, ChallengeAssignment } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const flagService = require('../services/flag.service');
const lifecycle = require('../services/event-lifecycle.service');

// Find the current user's team for a given hackathon (if any).
async function findUserTeamForEvent(userId, hackathonId) {
  if (!userId || !hackathonId) return null;
  const team = await Team.findOne({ hackathonId, 'members.userId': userId })
    .sort({ createdAt: -1 })
    .lean();
  if (team) return team;
  return Team.findOne({ hackathonId, leaderId: userId }).sort({ createdAt: -1 }).lean();
}

// Strip the flag hash before serving challenge data to clients.
function sanitize(c) {
  const obj = c.toJSON ? c.toJSON() : c;
  delete obj.flagHash;
  return obj;
}

// GET /hackathons/:id/challenges
// Returns per-event challenges with team-aware decoration:
//   - solvedByMyTeam (boolean)
//   - revealedHintIds (string[]) — so the UI knows which hints are unlocked
//   - currentPoints (now factors in any team-side dynamic scoring; for v1 = basePoints)
const listForHackathon = asyncHandler(async (req, res) => {
  const data = await Challenge.find({ hackathonId: req.params.id });
  const team = await findUserTeamForEvent(req.user?.id, req.params.id);
  const solvedIds = team ? new Set(await flagService.solvedChallengeIdsForTeam(team._id, req.params.id)) : new Set();
  const decorated = await Promise.all(data.map(async (c) => {
    const obj = sanitize(c);
    const revealed = team ? await flagService.revealedHintsForTeam(team._id, c._id) : [];
    const revealedSet = new Set(revealed);
    return {
      ...obj,
      solvedByMyTeam: solvedIds.has(c._id),
      revealedHintIds: revealed,
      // Hide unrevealed hint text from clients — keep id/order/cost only.
      hints: (obj.hints || []).map((h) => ({
        ...h,
        text: revealedSet.has(h.id) ? h.text : undefined,
        revealed: revealedSet.has(h.id),
      })),
    };
  }));
  return sendSuccess(res, decorated);
});

// GET /challenges/:id
const getOne = asyncHandler(async (req, res) => {
  const c = await Challenge.findById(req.params.id);
  if (!c) throw new ApiError('Challenge not found', 404);
  const team = await findUserTeamForEvent(req.user?.id, c.hackathonId);
  const solvedIds = team ? new Set(await flagService.solvedChallengeIdsForTeam(team._id, c.hackathonId)) : new Set();
  const revealed = team ? await flagService.revealedHintsForTeam(team._id, c._id) : [];
  const revealedSet = new Set(revealed);
  const obj = sanitize(c);
  return sendSuccess(res, {
    ...obj,
    solvedByMyTeam: solvedIds.has(c._id),
    revealedHintIds: revealed,
    hints: (obj.hints || []).map((h) => ({
      ...h,
      text: revealedSet.has(h.id) ? h.text : undefined,
      revealed: revealedSet.has(h.id),
    })),
  });
});

// POST /challenges/:id/submit  { flag }
const submitFlag = asyncHandler(async (req, res) => {
  const challenge = await Challenge.findById(req.params.id);
  if (!challenge) throw new ApiError('Challenge not found', 404);
  const team = await findUserTeamForEvent(req.user?.id, challenge.hackathonId);
  if (!team) throw new ApiError('You must be on a team for this event before submitting a flag.', 403);

  try {
    const result = await flagService.submitFlag({
      challengeId: challenge._id,
      teamId: team._id,
      userId: req.user.id,
      userName: req.user.name,
      submittedFlag: req.body?.flag ?? '',
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });
    return sendSuccess(res, result);
  } catch (err) {
    if (err.status) throw new ApiError(err.message, err.status);
    throw err;
  }
});

// POST /hints/:hintId/reveal
const revealHint = asyncHandler(async (req, res) => {
  // We need to know which event/team this is for. The hint id is unique so we
  // look it up + then resolve the user's team for that event.
  const challenge = await Challenge.findOne({ 'hints.id': req.params.hintId });
  if (!challenge) throw new ApiError('Hint not found', 404);
  const team = await findUserTeamForEvent(req.user?.id, challenge.hackathonId);
  if (!team) throw new ApiError('You must be on a team to reveal hints.', 403);

  try {
    const result = await flagService.revealHint({
      hintId: req.params.hintId,
      teamId: team._id,
      userId: req.user.id,
    });
    return sendSuccess(res, result);
  } catch (err) {
    if (err.status) throw new ApiError(err.message, err.status);
    throw err;
  }
});

// GET /hackathons/:id/ctf-leaderboard
const ctfLeaderboard = asyncHandler(async (req, res) => {
  const data = await flagService.ctfLeaderboard(req.params.id);
  return sendSuccess(res, data);
});

// GET /hackathons/:id/recent-solves
const recentSolves = asyncHandler(async (req, res) => {
  const data = await flagService.recentSolves(req.params.id, 20);
  return sendSuccess(res, data);
});

module.exports = { listForHackathon, getOne, submitFlag, revealHint, ctfLeaderboard, recentSolves };
