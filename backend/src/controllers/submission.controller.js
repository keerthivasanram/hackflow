const { Submission, Hackathon } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const lifecycle = require('../services/event-lifecycle.service');

const FORM_FIELDS = ['projectTitle', 'description', 'githubLink', 'demoVideoUrl', 'techStack', 'isDraft'];
function pick(body, fields) {
  const out = {};
  for (const f of fields) if (f in body && body[f] !== undefined) out[f] = body[f];
  return out;
}

// Reject participant-facing mutations once the event has moved past ACTIVE.
// Judges/organizers go through dedicated routes that bypass this check.
async function assertSubmissionsOpen(hackathonId) {
  if (!hackathonId) return;
  const ev = await Hackathon.findById(hackathonId).lean();
  if (!ev) return;
  const eff = lifecycle.effectiveStatus(ev);
  if (eff !== 'ACTIVE') {
    throw new ApiError(
      `Submissions are closed for this event (status: ${eff}). Contact organizer if this is unexpected.`,
      409,
    );
  }
}

const getOne = asyncHandler(async (req, res) => {
  const s = await Submission.findById(req.params.id);
  if (!s) throw new ApiError('Submission not found', 404);
  return sendSuccess(res, s.toJSON());
});

const getByTeam = asyncHandler(async (req, res) => {
  const s = await Submission.findOne({ teamId: req.params.teamId });
  return sendSuccess(res, s ? s.toJSON() : null);
});

const listByHackathon = asyncHandler(async (req, res) => {
  const data = await Submission.find({ hackathonId: req.params.id });
  return sendSuccess(res, data.map((s) => s.toJSON()));
});

const listAll = asyncHandler(async (_req, res) => {
  const data = await Submission.find({});
  return sendSuccess(res, data.map((s) => s.toJSON()));
});

const create = asyncHandler(async (req, res) => {
  const { teamId, hackathonId } = req.body;
  await assertSubmissionsOpen(hackathonId);
  const s = await Submission.create({
    teamId, hackathonId, ...pick(req.body, FORM_FIELDS),
    isDraft: req.body.isDraft !== false, isLocked: false, files: [],
  });
  return sendSuccess(res, s.toJSON(), 'Submission created', 201);
});

const update = asyncHandler(async (req, res) => {
  const existing = await Submission.findById(req.params.id);
  if (!existing) throw new ApiError('Submission not found', 404);
  if (existing.isLocked) throw new ApiError('Submission is locked and cannot be edited.', 409);
  await assertSubmissionsOpen(existing.hackathonId);
  const s = await Submission.findByIdAndUpdate(req.params.id, pick(req.body, FORM_FIELDS), { new: true });
  return sendSuccess(res, s.toJSON(), 'Submission updated');
});

const finalize = asyncHandler(async (req, res) => {
  const existing = await Submission.findById(req.params.id);
  if (!existing) throw new ApiError('Submission not found', 404);
  await assertSubmissionsOpen(existing.hackathonId);
  const s = await Submission.findByIdAndUpdate(req.params.id, { isDraft: false, submittedAt: new Date() }, { new: true });
  return sendSuccess(res, s.toJSON(), 'Submission finalized');
});

const setLock = asyncHandler(async (req, res) => {
  const s = await Submission.findByIdAndUpdate(req.params.id, { isLocked: !!req.body.isLocked }, { new: true });
  if (!s) throw new ApiError('Submission not found', 404);
  return sendSuccess(res, s.toJSON());
});

// Admin lock/unlock (return void-ish)
const lock = asyncHandler(async (req, res) => {
  await Submission.findByIdAndUpdate(req.params.id, { isLocked: true });
  return sendSuccess(res, {});
});
const unlock = asyncHandler(async (req, res) => {
  await Submission.findByIdAndUpdate(req.params.id, { isLocked: false });
  return sendSuccess(res, {});
});

// Stub signed URL (local disk strategy can replace this later)
const signedUrl = asyncHandler(async (req, res) => {
  const { fileName } = req.body;
  return sendSuccess(res, { url: `/uploads/${Date.now()}-${fileName}`, key: `uploads/${Date.now()}-${fileName}` });
});

module.exports = { getOne, getByTeam, listByHackathon, listAll, create, update, finalize, setLock, lock, unlock, signedUrl };
