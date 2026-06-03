const { Submission, Score, Hackathon } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const lifecycle = require('../services/event-lifecycle.service');

const CRITERIA = ['innovation', 'technicalComplexity', 'uiUx', 'scalability', 'presentation'];
const OUTLIER_SIGMA = 2;

function meanAndStd(values) {
  if (!values.length) return { mean: 0, std: 0 };
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) };
}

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

      // Per-criterion averages for transparency
      const criterionAverages = {};
      for (const k of CRITERIA) {
        const vals = list.map((x) => x[k] || 0);
        criterionAverages[k] = vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : 0;
      }

      const totals = list.map((x) => x.total || 0);
      const { mean, std } = meanAndStd(totals);
      // Mark scores diverging >2σ from the mean — surfaced, not auto-excluded.
      const outliers = std > 0
        ? list.filter((x) => Math.abs((x.total || 0) - mean) > OUTLIER_SIGMA * std).map((x) => x.id)
        : [];

      return {
        totalScore: Math.round(mean * 10) / 10,
        judgeCount,
        criterionAverages,
        scoreStdDev: Math.round(std * 10) / 10,
        outlierScoreIds: outliers,
        scores: list.map((x) => ({ ...x.toJSON(), isOutlier: outliers.includes(x.id) })),
        submission: {
          id: s.id, projectTitle: s.projectTitle, techStack: s.techStack,
          githubLink: s.githubLink, team: s.team,
        },
      };
    })
    .filter((e) => e.judgeCount > 0)
    .sort((a, b) => b.totalScore - a.totalScore)
    .map((e, i) => ({ rank: i + 1, ...e }));
  return ranked;
}

// GET /leaderboard/:hackathonId
// Respects results-publishing: when the event is COMPLETED/ARCHIVED but results
// aren't published yet, regular users see an empty placeholder. Privileged roles
// (admins, judges) always see the live data.
const get = asyncHandler(async (req, res) => {
  const event = await Hackathon.findById(req.params.hackathonId).lean();
  if (!event) return sendSuccess(res, []);
  const eff = lifecycle.effectiveStatus(event);
  if ((eff === 'COMPLETED' || eff === 'ARCHIVED') && !event.isResultsPublished) {
    const role = req.user?.roleKey;
    const isPrivileged = role === 'SUPER_ADMIN' || ['INSTITUTION_HOD', 'COORDINATOR', 'FACULTY_JUDGE'].includes(role);
    if (!isPrivileged) {
      return sendSuccess(res, { entries: [], resultsPublished: false, hidden: true });
    }
  }
  return sendSuccess(res, await computeLeaderboard(req.params.hackathonId));
});

// GET /leaderboard/:hackathonId/winners?limit=
const winners = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit) || 3;
  const h = await Hackathon.findById(req.params.hackathonId);
  if (h && Array.isArray(h.winners) && h.winners.length) {
    return sendSuccess(res, h.winners.slice(0, limit).map((w) => ({
      rank: w.rank, totalScore: w.totalScore ?? 0, judgeCount: w.judgeCount ?? 0,
      submission: { id: w.submissionId, projectTitle: w.projectTitle, techStack: [], team: { id: w.teamId, name: w.teamName } },
    })));
  }
  return sendSuccess(res, (await computeLeaderboard(req.params.hackathonId)).slice(0, limit));
});

module.exports = { get, winners };
