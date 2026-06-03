const {
  Submission, Score, Feedback, Judge, Hackathon, User, OrganizationMembership,
} = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const lifecycle = require('../services/event-lifecycle.service');

const CRITERIA = ['innovation', 'technicalComplexity', 'uiUx', 'scalability', 'presentation'];

function scoreTotal(d) {
  return CRITERIA.reduce((sum, k) => sum + (d[k] || 0), 0);
}

// Judges can score during JUDGING (live) + COMPLETED (for late backfills until ARCHIVED).
function isScoringWindow(eventStatus) {
  return eventStatus === 'JUDGING' || eventStatus === 'COMPLETED';
}

// Anti-bias: judge belongs to the same org as the submitting team's leader.
async function isOwnOrgBias(judgeId, submission) {
  if (!submission?.team?.id && !submission?.teamId) return false;
  const judge = await User.findById(judgeId).lean();
  if (!judge?.institutionId) return false;
  // Use the membership table; team.leaderId would also work but membership is the
  // authoritative org-of-record (cross-org judges happen).
  const leaderMembership = await OrganizationMembership.findOne({
    userId: submission.team?.leaderId,
    organizationId: judge.institutionId,
  }).lean();
  return !!leaderMembership;
}

// GET /judge/events — events that have finalized submissions
const events = asyncHandler(async (req, res) => {
  const subs = await Submission.find({ isDraft: false });
  const ids = [...new Set(subs.map((s) => s.hackathonId).filter(Boolean))];
  const hacks = await Hackathon.find({ _id: { $in: ids } });
  // Decorate so the judge UI knows which events are open for scoring.
  const decorated = hacks.map((h) => {
    const obj = h.toJSON();
    const eff = lifecycle.effectiveStatus(obj);
    return {
      id: obj.id,
      title: obj.title,
      status: obj.status,
      effectiveStatus: eff,
      scoringOpen: isScoringWindow(eff),
    };
  });
  return sendSuccess(res, decorated);
});

// GET /judge/projects?hackathonId=
const projects = asyncHandler(async (req, res) => {
  const judgeId = req.user.id;
  const q = { isDraft: false };
  if (req.query.hackathonId) q.hackathonId = req.query.hackathonId;
  const subs = await Submission.find(q);
  const subIds = subs.map((s) => s.id);
  const scores = await Score.find({ submissionId: { $in: subIds }, judgeId });
  const feedbacks = await Feedback.find({ submissionId: { $in: subIds }, judgeId });
  const scoreBy = Object.fromEntries(scores.map((s) => [s.submissionId, s.toJSON()]));
  const fbBy = Object.fromEntries(feedbacks.map((f) => [f.submissionId, f.toJSON()]));
  return sendSuccess(res, subs.map((s) => ({
    submission: s.toJSON(),
    isScored: !!scoreBy[s.id],
    score: scoreBy[s.id],
    feedback: fbBy[s.id],
    hackathonId: s.hackathonId,
  })));
});

// GET /judge/submissions/:id — judge view with bias warning + scoring window state
const getForJudge = asyncHandler(async (req, res) => {
  const judgeId = req.user.id;
  const submission = await Submission.findById(req.params.id);
  if (!submission) throw new ApiError('Submission not found', 404);
  const event = submission.hackathonId ? await Hackathon.findById(submission.hackathonId).lean() : null;
  const eff = event ? lifecycle.effectiveStatus(event) : null;
  const score = await Score.findOne({ submissionId: req.params.id, judgeId });
  const feedback = await Feedback.findOne({ submissionId: req.params.id, judgeId });
  const ownOrgBias = await isOwnOrgBias(judgeId, submission.toJSON());
  return sendSuccess(res, {
    submission: submission.toJSON(),
    score: score ? score.toJSON() : undefined,
    feedback: feedback ? feedback.toJSON() : undefined,
    scoringOpen: eff ? isScoringWindow(eff) : true,
    eventStatus: eff,
    ownOrgBias,                                  // UI surfaces a warning, doesn't block
  });
});

// POST/PUT /judge/submissions/:id/score — upsert this judge's score
const upsertScore = asyncHandler(async (req, res) => {
  const judgeId = req.user.id;
  const submissionId = req.params.id;
  const submission = await Submission.findById(submissionId);
  if (!submission) throw new ApiError('Submission not found', 404);

  // Lifecycle gate — scoring only during JUDGING or COMPLETED.
  if (submission.hackathonId) {
    const event = await Hackathon.findById(submission.hackathonId).lean();
    const eff = event ? lifecycle.effectiveStatus(event) : null;
    if (eff && !isScoringWindow(eff)) {
      throw new ApiError(`Scoring is closed for this event (status: ${eff}).`, 409);
    }
  }

  // Validate criterion values (0-10).
  for (const k of CRITERIA) {
    const v = req.body[k];
    if (v != null && (typeof v !== 'number' || v < 0 || v > 10)) {
      throw new ApiError(`Invalid score for ${k} (must be 0-10).`, 400);
    }
  }

  const total = scoreTotal(req.body);
  const fields = {
    innovation: req.body.innovation, technicalComplexity: req.body.technicalComplexity,
    uiUx: req.body.uiUx, scalability: req.body.scalability, presentation: req.body.presentation,
    total, judge: { id: judgeId, name: req.user.name },
  };
  const score = await Score.findOneAndUpdate(
    { submissionId, judgeId },
    { $set: fields, $setOnInsert: { submissionId, judgeId } },
    { new: true, upsert: true },
  );
  return sendSuccess(res, score.toJSON());
});

// POST /judge/submissions/:id/feedback — upsert this judge's feedback
const upsertFeedback = asyncHandler(async (req, res) => {
  const judgeId = req.user.id;
  const submissionId = req.params.id;
  const submission = await Submission.findById(submissionId);
  if (!submission) throw new ApiError('Submission not found', 404);
  if (submission.hackathonId) {
    const event = await Hackathon.findById(submission.hackathonId).lean();
    const eff = event ? lifecycle.effectiveStatus(event) : null;
    if (eff && !isScoringWindow(eff)) {
      throw new ApiError(`Feedback is closed for this event (status: ${eff}).`, 409);
    }
  }
  const fb = await Feedback.findOneAndUpdate(
    { submissionId, judgeId },
    { $set: { text: req.body.text, judge: { id: judgeId, name: req.user.name } }, $setOnInsert: { submissionId, judgeId } },
    { new: true, upsert: true },
  );
  return sendSuccess(res, fb.toJSON());
});

// GET /judge/assignments
const assignments = asyncHandler(async (req, res) => {
  const data = await Judge.find({ userId: req.user.id });
  return sendSuccess(res, data.map((j) => j.toJSON()));
});

module.exports = { events, projects, getForJudge, upsertScore, upsertFeedback, assignments, CRITERIA };
