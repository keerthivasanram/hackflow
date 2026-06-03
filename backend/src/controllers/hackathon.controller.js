const { Hackathon, Announcement, Registration, Submission, EventInviteLink } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const lifecycle = require('../services/event-lifecycle.service');

/** Attach live registeredCount / submissionCount + lifecycle decoration to an event. */
async function withCounts(h) {
  const obj = h.toJSON ? h.toJSON() : h;
  const [registeredCount, submissionCount] = await Promise.all([
    Registration.countDocuments({ hackathonId: obj.id }),
    Submission.countDocuments({ hackathonId: obj.id, isDraft: false }),
  ]);
  return lifecycle.decorate({ ...obj, registeredCount, submissionCount });
}

/** Cheap decoration only — for list endpoints where per-event count queries are expensive. */
function present(h) {
  const obj = h.toJSON ? h.toJSON() : h;
  return lifecycle.decorate(obj);
}

async function ensureInviteLink(h, accessMode, createdById, createdByName) {
  if (accessMode !== 'PUBLIC' && h.institutionId && !h.eventInviteToken) {
    const token = `evt_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    h.eventInviteToken = token;
    await h.save();

    const days = 7;
    await EventInviteLink.updateMany({ eventId: h.id, isActive: true }, { isActive: false });
    await EventInviteLink.create({
      token,
      eventId: h.id,
      eventTitle: h.title,
      institutionId: h.institutionId,
      institutionName: h.institutionName,
      createdById: createdById || h.organizerId || 'system',
      createdByName: createdByName || 'System Auto-Gen',
      expiresAt: new Date(Date.now() + days * 24 * 3600 * 1000),
      usedCount: 0,
      isActive: true,
    });
  }
}

const CREATE_FIELDS = [
  'title', 'description', 'theme', 'rules', 'startDate', 'endDate', 'submissionDeadline',
  'registrationDeadline', 'prizePool', 'bannerUrl', 'logoUrl', 'maxTeamSize', 'minTeamSize',
  'type', 'typeKey', 'visibility', 'mode', 'location', 'tags', 'requireApproval',
  'allowSoloTeams', 'accessMode', 'institutionId', 'institutionName', 'prizes',
];

function pick(body, fields) {
  const out = {};
  for (const f of fields) if (f in body && body[f] !== undefined) out[f] = body[f];
  return out;
}

// GET /hackathons — public browse (org-private events excluded), paginated
const list = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const q = { $or: [{ institutionId: { $in: [null, undefined] } }, { accessMode: 'PUBLIC' }] };
  if (status && status !== 'ALL') q.status = status;
  if (search) q.title = { $regex: search, $options: 'i' };
  const data = await Hackathon.find(q).sort({ createdAt: -1 });
  return sendSuccess(res, { data: data.map(present), total: data.length, page: 1, pageSize: data.length, hasMore: false });
});

// GET /hackathons/:id
const getOne = asyncHandler(async (req, res) => {
  const h = await Hackathon.findById(req.params.id);
  if (!h) throw new ApiError('Event not found', 404);
  return sendSuccess(res, await withCounts(h));
});

// GET /institutions/:institutionId/hackathons
const listByInstitution = asyncHandler(async (req, res) => {
  const isSuperAdmin = req.user.roleKey === 'SUPER_ADMIN';
  if (!isSuperAdmin && req.user.institutionId !== req.params.institutionId) {
    throw new ApiError('You are not authorized to view this institution\'s events', 403);
  }
  const data = await Hackathon.find({ institutionId: req.params.institutionId }).sort({ createdAt: -1 });
  return sendSuccess(res, await Promise.all(data.map(withCounts)));
});

// POST /hackathons
const create = asyncHandler(async (req, res) => {
  const data = pick(req.body, CREATE_FIELDS);
  const eventInviteToken = (data.accessMode !== 'PUBLIC' && data.institutionId)
    ? `evt_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
    : undefined;
  const h = await Hackathon.create({
    ...data,
    status: 'DRAFT',
    organizerId: req.user.id,
    eventInviteToken,
    isResultsPublished: false,
  });
  if (data.accessMode !== 'PUBLIC' && data.institutionId && eventInviteToken) {
    const days = 7;
    await EventInviteLink.create({
      token: eventInviteToken,
      eventId: h.id,
      eventTitle: h.title,
      institutionId: h.institutionId,
      institutionName: h.institutionName,
      createdById: req.user.id,
      createdByName: req.user.name || 'Organizer',
      expiresAt: new Date(Date.now() + days * 24 * 3600 * 1000),
      usedCount: 0,
      isActive: true,
    });
  }
  return sendSuccess(res, h.toJSON(), 'Event created', 201);
});

// PUT /hackathons/:id
const update = asyncHandler(async (req, res) => {
  const data = pick(req.body, CREATE_FIELDS);
  const h = await Hackathon.findByIdAndUpdate(req.params.id, data, { new: true });
  if (!h) throw new ApiError('Event not found', 404);
  await ensureInviteLink(h, data.accessMode || h.accessMode, req.user.id, req.user.name);
  return sendSuccess(res, h.toJSON(), 'Event updated');
});

// PATCH /hackathons/:id — generic patch (status / results / winners)
const patch = asyncHandler(async (req, res) => {
  const allowed = pick(req.body, ['status', 'isResultsPublished', 'winners', ...CREATE_FIELDS]);
  const h = await Hackathon.findByIdAndUpdate(req.params.id, allowed, { new: true });
  if (!h) throw new ApiError('Event not found', 404);
  await ensureInviteLink(h, allowed.accessMode || h.accessMode, req.user.id, req.user.name);
  return sendSuccess(res, h.toJSON());
});

// PATCH /hackathons/:id/publish
const publish = asyncHandler(async (req, res) => {
  const h = await Hackathon.findByIdAndUpdate(req.params.id, { status: 'PUBLISHED', publishedAt: new Date() }, { new: true });
  if (!h) throw new ApiError('Event not found', 404);
  await ensureInviteLink(h, h.accessMode, req.user.id, req.user.name);
  return sendSuccess(res, h.toJSON(), 'Event published');
});

// PATCH /hackathons/:id/results-published
const setResultsPublished = asyncHandler(async (req, res) => {
  const existing = await Hackathon.findById(req.params.id).lean();
  if (!existing) throw new ApiError('Event not found', 404);
  const eff = lifecycle.effectiveStatus(existing);
  // Can only publish results once the event has reached JUDGING or later.
  if (req.body.isPublished && !['JUDGING', 'COMPLETED', 'ARCHIVED'].includes(eff)) {
    throw new ApiError(`Cannot publish results yet — event is ${eff}. Wait until JUDGING or later.`, 409);
  }
  const h = await Hackathon.findByIdAndUpdate(req.params.id, { isResultsPublished: !!req.body.isPublished }, { new: true });
  return sendSuccess(res, h.toJSON());
});

// POST /hackathons/:id/winners — declare winners, complete the event, publish results
const declareWinners = asyncHandler(async (req, res) => {
  const existing = await Hackathon.findById(req.params.id).lean();
  if (!existing) throw new ApiError('Event not found', 404);
  const eff = lifecycle.effectiveStatus(existing);
  // Winners can only be declared once judging is open or done.
  if (!['JUDGING', 'COMPLETED'].includes(eff)) {
    throw new ApiError(`Cannot declare winners yet — event is ${eff}. Wait until JUDGING.`, 409);
  }
  const winners = Array.isArray(req.body.winners) ? req.body.winners : [];
  const h = await Hackathon.findByIdAndUpdate(
    req.params.id,
    { winners, isResultsPublished: true, status: 'COMPLETED', completedAt: new Date() },
    { new: true },
  );
  return sendSuccess(res, h.toJSON(), 'Winners announced');
});

// DELETE /hackathons/:id
const remove = asyncHandler(async (req, res) => {
  await Hackathon.findByIdAndDelete(req.params.id);
  return sendSuccess(res, {}, 'Event deleted');
});

// GET /hackathons/:id/announcements
const listAnnouncements = asyncHandler(async (req, res) => {
  const data = await Announcement.find({ hackathonId: req.params.id }).sort({ createdAt: -1 });
  return sendSuccess(res, data.map((a) => a.toJSON()));
});

// POST /hackathons/:id/announcements
const createAnnouncement = asyncHandler(async (req, res) => {
  const { title, body, isPublished } = req.body;
  const a = await Announcement.create({ hackathonId: req.params.id, title, body, isPublished: isPublished !== false });
  return sendSuccess(res, a.toJSON(), 'Announcement posted', 201);
});

module.exports = {
  list, getOne, listByInstitution, create, update, patch, publish,
  setResultsPublished, declareWinners, remove, listAnnouncements, createAnnouncement,
};
