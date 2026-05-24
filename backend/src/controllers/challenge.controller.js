const { Challenge } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /hackathons/:id/challenges
const listForHackathon = asyncHandler(async (req, res) => {
  const data = await Challenge.find({ hackathonId: req.params.id });
  return sendSuccess(res, data.map((c) => ({ ...c.toJSON(), solvedByMyTeam: false, currentPoints: c.currentPoints })));
});

// GET /challenges/:id
const getOne = asyncHandler(async (req, res) => {
  const c = await Challenge.findById(req.params.id);
  if (!c) throw new ApiError('Challenge not found', 404);
  return sendSuccess(res, { ...c.toJSON(), solvedByMyTeam: false });
});

// POST /hints/:hintId/reveal
const revealHint = asyncHandler(async (req, res) => {
  return sendSuccess(res, { id: req.params.hintId, challengeId: '', text: 'Hint revealed.', pointCost: 10, order: 1, revealed: true });
});

// GET /hackathons/:id/ctf-leaderboard
const ctfLeaderboard = asyncHandler(async (_req, res) => sendSuccess(res, []));

// GET /hackathons/:id/recent-solves
const recentSolves = asyncHandler(async (_req, res) => sendSuccess(res, []));

module.exports = { listForHackathon, getOne, revealHint, ctfLeaderboard, recentSolves };
