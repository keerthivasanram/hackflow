const { Organization, OrganizationRequest, Invitation } = require('../models');
const config = require('../config/env');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const analyticsService = require('../services/analytics.service');

function makeToken() { return `inv_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`; }

// POST /organization-requests  (public)
const submitRequest = asyncHandler(async (req, res) => {
  const r = await OrganizationRequest.create({ ...req.body, status: 'PENDING' });
  return sendSuccess(res, r.toJSON(), 'Request submitted', 201);
});

// GET /organization-requests?status=
const listRequests = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.status) q.status = req.query.status;
  const data = await OrganizationRequest.find(q).sort({ createdAt: -1 });
  return sendSuccess(res, data.map((r) => r.toJSON()));
});

// POST /organization-requests/:id/approve → { organization, inviteLink }
const approveRequest = asyncHandler(async (req, res) => {
  const reqDoc = await OrganizationRequest.findById(req.params.id);
  if (!reqDoc) throw new ApiError('Request not found', 404);
  const slug = reqDoc.orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const org = await Organization.create({
    name: reqDoc.orgName, slug, type: reqDoc.orgType, status: 'PENDING_SETUP',
    hodName: reqDoc.contactName, userCount: 0, eventCount: 0,
  });
  reqDoc.status = 'APPROVED';
  reqDoc.reviewedAt = new Date();
  reqDoc.createdInstitutionId = org.id;
  await reqDoc.save();

  const token = makeToken();
  await Invitation.create({
    token, email: reqDoc.contactEmail, institutionId: org.id, institutionName: org.name,
    roleId: 'role-institution_hod', roleKey: 'INSTITUTION_HOD', roleName: 'HOD', kind: 'ORG_ADMIN',
    status: 'PENDING', expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
  });
  const inviteLink = `${config.clientUrl}/invite/accept?token=${token}`;
  return sendSuccess(res, { organization: org.toJSON(), inviteLink }, 'Organization approved');
});

// POST /organization-requests/:id/reject  { reason }
const rejectRequest = asyncHandler(async (req, res) => {
  const r = await OrganizationRequest.findByIdAndUpdate(req.params.id, { status: 'REJECTED', rejectionReason: req.body.reason, reviewedAt: new Date() }, { new: true });
  if (!r) throw new ApiError('Request not found', 404);
  return sendSuccess(res, r.toJSON());
});

// GET /organizations
const listOrgs = asyncHandler(async (_req, res) => {
  const data = await Organization.find({}).sort({ createdAt: -1 });
  return sendSuccess(res, data.map((o) => o.toJSON()));
});

const setStatus = asyncHandler(async (req, res) => {
  const o = await Organization.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  if (!o) throw new ApiError('Organization not found', 404);
  return sendSuccess(res, o.toJSON());
});
const verify = asyncHandler(async (req, res) => {
  const o = await Organization.findByIdAndUpdate(req.params.id, { verified: !!req.body.verified }, { new: true });
  if (!o) throw new ApiError('Organization not found', 404);
  return sendSuccess(res, o.toJSON());
});
const setTrust = asyncHandler(async (req, res) => {
  const o = await Organization.findByIdAndUpdate(req.params.id, { trustScore: Math.max(0, Math.min(100, Number(req.body.trustScore) || 0)) }, { new: true });
  if (!o) throw new ApiError('Organization not found', 404);
  return sendSuccess(res, o.toJSON());
});

// GET /platform/stats
const platformStats = asyncHandler(async (_req, res) => {
  const [totalOrganizations, pendingRequests, activeOrganizations, suspendedOrganizations] = await Promise.all([
    Organization.countDocuments({}),
    OrganizationRequest.countDocuments({ status: 'PENDING' }),
    Organization.countDocuments({ status: 'ACTIVE' }),
    Organization.countDocuments({ status: 'SUSPENDED' }),
  ]);
  const orgs = await Organization.find({});
  return sendSuccess(res, {
    totalOrganizations, pendingRequests, activeOrganizations, suspendedOrganizations,
    totalUsers: orgs.reduce((s, o) => s + (o.userCount || 0), 0),
    totalEvents: orgs.reduce((s, o) => s + (o.eventCount || 0), 0),
  });
});

// GET /organizations/public-list
const listOrgsPublic = asyncHandler(async (req, res) => {
  const q = { status: 'ACTIVE' };
  if (req.query.search) {
    q.name = { $regex: req.query.search, $options: 'i' };
  }
  const data = await Organization.find(q).sort({ name: 1 });
  return sendSuccess(res, data.map((o) => ({
    id: o.id || o._id,
    name: o.name,
    type: o.type,
    hodName: o.hodName,
    verified: o.verified
  })));
});

// GET /organizations/:id/analytics
const orgAnalytics = asyncHandler(async (req, res) => {
  // Authorization: SUPER_ADMIN sees any; HOD/Coordinator only their own org.
  const isPlatform = req.user?.roleKey === 'SUPER_ADMIN'
    || (req.permissions || []).includes('platform:view_analytics');
  if (!isPlatform && req.user?.institutionId !== req.params.id) {
    throw new ApiError('You can only view your own organization\'s analytics.', 403);
  }
  return sendSuccess(res, await analyticsService.orgAnalytics(req.params.id));
});

module.exports = { submitRequest, listRequests, approveRequest, rejectRequest, listOrgs, setStatus, verify, setTrust, platformStats, listOrgsPublic, orgAnalytics };
