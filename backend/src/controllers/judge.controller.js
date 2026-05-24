const { Submission, Score, Feedback, Judge, Hackathon } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

function scoreTotal(d) {
  return (d.innovation || 0) + (d.technicalComplexity || 0) + (d.uiUx || 0) + (d.scalability || 0) + (d.presentation || 0);
}

// GET /judge/events — events that have finalized submissions
const events = asyncHandler(async (req, res) => {
  const subs = await Submission.find({ isDraft: false });
  const ids = [...new Set(subs.map((s) => s.hackathonId).filter(Boolean))];
  const hacks = await Hackathon.find({ _id: { $in: ids } });
  const titleById = Object.fromEntries(hacks.map((h) => [h.id, h.title]));
  return sendSuccess(res, ids.map((id) => ({ id, title: titleById[id] || id })));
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

// GET /judge/submissions/:id
const getForJudge = asyncHandler(async (req, res) => {
  const judgeId = req.user.id;
  const submission = await Submission.findById(req.params.id);
  if (!submission) throw new ApiError('Submission not found', 404);
  const score = await Score.findOne({ submissionId: req.params.id, judgeId });
  const feedback = await Feedback.findOne({ submissionId: req.params.id, judgeId });
  return sendSuccess(res, { submission: submission.toJSON(), score: score ? score.toJSON() : undefined, feedback: feedback ? feedback.toJSON() : undefined });
});

// POST/PUT /judge/submissions/:id/score — upsert this judge's score
const upsertScore = asyncHandler(async (req, res) => {
  const judgeId = req.user.id;
  const submissionId = req.params.id;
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

module.exports = { events, projects, getForJudge, upsertScore, upsertFeedback, assignments };
