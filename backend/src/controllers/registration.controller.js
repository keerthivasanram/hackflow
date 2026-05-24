const { Registration } = require('../models');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// GET /hackathons/:id/registrations?status=
const list = asyncHandler(async (req, res) => {
  const q = { hackathonId: req.params.id };
  if (req.query.status) q.status = req.query.status;
  const data = await Registration.find(q).sort({ registeredAt: -1 });
  return sendSuccess(res, data.map((r) => r.toJSON()));
});

// POST /registrations/bulk-approve  { ids }
const bulkApprove = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  const r = await Registration.updateMany({ _id: { $in: ids } }, { status: 'APPROVED', approvedAt: new Date(), approvedBy: req.user.id });
  return sendSuccess(res, { approved: r.modifiedCount });
});

// POST /registrations/bulk-reject  { ids, reason }
const bulkReject = asyncHandler(async (req, res) => {
  const ids = Array.isArray(req.body.ids) ? req.body.ids : [];
  const r = await Registration.updateMany({ _id: { $in: ids } }, { status: 'REJECTED', rejectionReason: req.body.reason });
  return sendSuccess(res, { rejected: r.modifiedCount });
});

// POST /hackathons/:id/promote-waitlist  { count }
const promoteWaitlist = asyncHandler(async (req, res) => {
  const count = Number(req.body.count) || 10;
  const waitlisted = await Registration.find({ hackathonId: req.params.id, status: 'WAITLISTED' }).limit(count);
  const ids = waitlisted.map((r) => r._id);
  await Registration.updateMany({ _id: { $in: ids } }, { status: 'APPROVED', approvedAt: new Date() });
  return sendSuccess(res, { promoted: ids.length });
});

// POST /hackathons/:id/register  { formData }
const register = asyncHandler(async (req, res) => {
  const u = req.user;
  const existing = await Registration.findOne({ hackathonId: req.params.id, userId: u.id });
  if (existing) return sendSuccess(res, existing.toJSON(), 'Already registered');
  const reg = await Registration.create({
    hackathonId: req.params.id,
    userId: u.id,
    status: 'PENDING',
    registeredAt: new Date(),
    formData: req.body.formData,
    user: { id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl, college: u.college, company: u.company },
  });
  return sendSuccess(res, reg.toJSON(), 'Registered', 201);
});

module.exports = { list, bulkApprove, bulkReject, promoteWaitlist, register };
