const { Submission, Score, Hackathon } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

async function computeLeaderboard(hackathonId) {
  const subs = await Submission.find({ hackathonId, isDraft: false });
  const subIds = subs.map((s) => s.id);
  const scores = await Score.find({ submissionId: { $in: subIds } });
  const bySub = {};
  for (const sc of scores) {
    (bySub[sc.submissionId] = bySub[sc.submissionId] || []).push(sc);
  }
  const ranked = subs
    .map((s) => {
      const list = bySub[s.id] || [];
      const judgeCount = list.length;
      const avg = judgeCount ? list.reduce((a, x) => a + (x.total || 0), 0) / judgeCount : 0;
      return {
        totalScore: Math.round(avg * 10) / 10,
        judgeCount,
        scores: list.map((x) => x.toJSON()),
        submission: { id: s.id, projectTitle: s.projectTitle, techStack: s.techStack, githubLink: s.githubLink, team: s.team },
      };
    })
    .filter((e) => e.judgeCount > 0)
    .sort((a, b) => b.totalScore - a.totalScore)
    .map((e, i) => ({ rank: i + 1, ...e }));
  return ranked;
}

// GET /leaderboard/:hackathonId
const get = asyncHandler(async (req, res) => {
  return sendSuccess(res, await computeLeaderboard(req.params.hackathonId));
});

// GET /leaderboard/:hackathonId/winners?limit=
const winners = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) || 3;
  const h = await Hackathon.findById(req.params.hackathonId);
  if (h && Array.isArray(h.winners) && h.winners.length) {
    return sendSuccess(res, h.winners.slice(0, limit).map((w) => ({
      rank: w.rank, totalScore: 0, judgeCount: 0,
      submission: { id: w.submissionId, projectTitle: w.projectTitle, techStack: [], team: { id: w.teamId, name: w.teamName } },
    })));
  }
  return sendSuccess(res, (await computeLeaderboard(req.params.hackathonId)).slice(0, limit));
});

module.exports = { get, winners };
