const { Hackathon, Announcement, Registration, Submission } = require('../models');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

/** Attach live registeredCount / submissionCount to an event for accurate dashboards. */
async function withCounts(h) {
  const obj = h.toJSON();
  const [registeredCount, submissionCount] = await Promise.all([
    Registration.countDocuments({ hackathonId: obj.id }),
    Submission.countDocuments({ hackathonId: obj.id, isDraft: false }),
  ]);
  return { ...obj, registeredCount, submissionCount };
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
  return sendSuccess(res, { data: data.map((h) => h.toJSON()), total: data.length, page: 1, pageSize: data.length, hasMore: false });
});

// GET /hackathons/:id
const getOne = asyncHandler(async (req, res) => {
  const h = await Hackathon.findById(req.params.id);
  if (!h) throw new ApiError('Event not found', 404);
  return sendSuccess(res, await withCounts(h));
});

// GET /institutions/:institutionId/hackathons
const listByInstitution = asyncHandler(async (req, res) => {
  const data = await Hackathon.find({ institutionId: req.params.institutionId }).sort({ createdAt: -1 });
  return sendSuccess(res, await Promise.all(data.map(withCounts)));
});

// POST /hackathons
const create = asyncHandler(async (req, res) => {
  const data = pick(req.body, CREATE_FIELDS);
  const eventInviteToken = data.accessMode === 'INVITE_LINK'
    ? `evt_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
    : undefined;
  const h = await Hackathon.create({
    ...data,
    status: 'DRAFT',
    organizerId: req.user.id,
    eventInviteToken,
    isResultsPublished: false,
  });
  return sendSuccess(res, h.toJSON(), 'Event created', 201);
});

// PUT /hackathons/:id
const update = asyncHandler(async (req, res) => {
  const h = await Hackathon.findByIdAndUpdate(req.params.id, pick(req.body, CREATE_FIELDS), { new: true });
  if (!h) throw new ApiError('Event not found', 404);
  return sendSuccess(res, h.toJSON(), 'Event updated');
});

// PATCH /hackathons/:id — generic patch (status / results / winners)
const patch = asyncHandler(async (req, res) => {
  const allowed = pick(req.body, ['status', 'isResultsPublished', 'winners', ...CREATE_FIELDS]);
  const h = await Hackathon.findByIdAndUpdate(req.params.id, allowed, { new: true });
  if (!h) throw new ApiError('Event not found', 404);
  return sendSuccess(res, h.toJSON());
});

// PATCH /hackathons/:id/publish
const publish = asyncHandler(async (req, res) => {
  const h = await Hackathon.findByIdAndUpdate(req.params.id, { status: 'PUBLISHED', publishedAt: new Date() }, { new: true });
  if (!h) throw new ApiError('Event not found', 404);
  return sendSuccess(res, h.toJSON(), 'Event published');
});

// PATCH /hackathons/:id/results-published
const setResultsPublished = asyncHandler(async (req, res) => {
  const h = await Hackathon.findByIdAndUpdate(req.params.id, { isResultsPublished: !!req.body.isPublished }, { new: true });
  if (!h) throw new ApiError('Event not found', 404);
  return sendSuccess(res, h.toJSON());
});

// POST /hackathons/:id/winners — declare winners, complete the event, publish results
const declareWinners = asyncHandler(async (req, res) => {
  const winners = Array.isArray(req.body.winners) ? req.body.winners : [];
  const h = await Hackathon.findByIdAndUpdate(
    req.params.id,
    { winners, isResultsPublished: true, status: 'COMPLETED' },
    { new: true },
  );
  if (!h) throw new ApiError('Event not found', 404);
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
