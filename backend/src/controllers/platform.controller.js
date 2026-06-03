const { Hackathon, Submission, Judge, ActivityEntry } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const analyticsService = require('../services/analytics.service');

// GET /platform/live-stats
const liveStats = asyncHandler(async (_req, res) => {
  const [activeEvents, liveSubmissions, onlineJudges] = await Promise.all([
    Hackathon.countDocuments({ status: { $in: ['ACTIVE', 'JUDGING'] } }),
    Submission.countDocuments({ isDraft: false }),
    Judge.countDocuments({}),
  ]);
  return sendSuccess(res, {
    onlineUsers: 0, activeEvents, liveSubmissions, onlineJudges,
    trafficRpm: 0, openFlags: 0, pendingApprovals: await Hackathon.countDocuments({ status: 'PENDING_REVIEW' }),
  });
});

// GET /platform/activity
const activity = asyncHandler(async (_req, res) => {
  const entries = await ActivityEntry.find({}).sort({ createdAt: -1 }).limit(40);
  return sendSuccess(res, entries.map((a) => ({ id: a.id, kind: a.targetType, text: a.action, org: '', severity: 'info', at: a.createdAt })));
});

// GET /platform/events
const events = asyncHandler(async (_req, res) => {
  const data = await Hackathon.find({}).sort({ createdAt: -1 });
  return sendSuccess(res, data.map((h) => ({ ...h.toJSON(), org: h.institutionName || 'Public' })));
});

// GET /platform/events/review
const eventsReview = asyncHandler(async (_req, res) => {
  const data = await Hackathon.find({ status: 'PENDING_REVIEW' });
  return sendSuccess(res, data.map((h) => ({ id: h.id, title: h.title, org: h.institutionName || 'Public', type: h.type, submittedAt: h.createdAt, status: h.status })));
});

const approveEvent = asyncHandler(async (req, res) => {
  await Hackathon.findByIdAndUpdate(req.params.id, { status: 'PUBLISHED' });
  return sendSuccess(res, { ok: true });
});
const rejectEvent = asyncHandler(async (req, res) => {
  await Hackathon.findByIdAndUpdate(req.params.id, { status: 'REJECTED' });
  return sendSuccess(res, { ok: true });
});

// GET /platform/analytics
const analytics = asyncHandler(async (_req, res) => {
  return sendSuccess(res, await analyticsService.platformAnalytics());
});

module.exports = { liveStats, activity, events, eventsReview, approveEvent, rejectEvent, analytics };
