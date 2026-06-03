const { OrganizationMembership } = require('../models');
const { SYSTEM_ROLES } = require('../rbac/catalog');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

function roleMeta(roleKey) {
  const r = SYSTEM_ROLES.find((x) => x.key === roleKey);
  return { name: r ? r.name : roleKey, scope: r ? r.scope : 'ORG' };
}

const listByOrg = asyncHandler(async (req, res) => {
  const data = await OrganizationMembership.find({ organizationId: req.params.id }).sort({ createdAt: -1 });
  return sendSuccess(res, data.map((m) => m.toJSON()));
});

const listByUser = asyncHandler(async (req, res) => {
  const data = await OrganizationMembership.find({ userId: req.params.id });
  return sendSuccess(res, data.map((m) => m.toJSON()));
});

const roleMembers = asyncHandler(async (req, res) => {
  const data = await OrganizationMembership.find({ organizationId: req.params.id, roleKey: req.params.roleKey, status: 'ACTIVE' });
  return sendSuccess(res, data.map((m) => m.toJSON()));
});

const create = asyncHandler(async (req, res) => {
  const b = req.body;
  const meta = roleMeta(b.roleKey);
  // De-dupe on (userId, organizationId)
  await OrganizationMembership.deleteMany({ userId: b.userId, organizationId: b.organizationId });
  const m = await OrganizationMembership.create({
    userId: b.userId, userName: b.userName, userEmail: b.userEmail, userAvatarUrl: b.userAvatarUrl,
    organizationId: b.organizationId, organizationName: b.organizationName,
    roleId: b.roleId || `role-${(b.roleKey || 'participant').toLowerCase()}`,
    roleKey: b.roleKey, roleName: b.roleName || meta.name, scope: b.scope || meta.scope,
    status: b.status || 'INVITED', invitedById: b.invitedById, invitationId: b.invitationId,
    activatedAt: (b.status === 'ACTIVE') ? new Date() : undefined,
  });
  return sendSuccess(res, m.toJSON(), 'Membership created', 201);
});

const setStatus = asyncHandler(async (req, res) => {
  const m = await OrganizationMembership.findById(req.params.id);
  if (!m) throw new ApiError('Membership not found', 404);
  m.status = req.body.status;
  if (req.body.status === 'ACTIVE' && !m.activatedAt) m.activatedAt = new Date();
  await m.save();
  return sendSuccess(res, m.toJSON());
});

// POST /invitations/:id/activate-membership
const activateByInvitation = asyncHandler(async (req, res) => {
  const m = await OrganizationMembership.findOne({ invitationId: req.params.id });
  if (!m) return sendSuccess(res, null);
  m.status = 'ACTIVE';
  m.activatedAt = new Date();
  if (req.body.id) m.userId = req.body.id;
  if (req.body.name) m.userName = req.body.name;
  if (req.body.email) m.userEmail = req.body.email;
  await m.save();
  return sendSuccess(res, m.toJSON());
});

// POST /organizations/join
const joinOrg = asyncHandler(async (req, res) => {
  const { organizationId } = req.body;
  if (!organizationId) throw new ApiError('Organization ID is required', 400);

  const { Organization, User } = require('../models');
  const org = await Organization.findById(organizationId);
  if (!org) throw new ApiError('Organization not found', 404);

  // De-duplicate membership
  await OrganizationMembership.deleteMany({ userId: req.user.id, organizationId: org.id });

  // Create membership
  const membership = await OrganizationMembership.create({
    userId: req.user.id,
    userName: req.user.name,
    userEmail: req.user.email,
    userAvatarUrl: req.user.avatarUrl,
    organizationId: org.id,
    organizationName: org.name,
    roleId: 'role-participant',
    roleKey: 'PARTICIPANT',
    roleName: 'Participant',
    scope: 'ORG',
    status: 'ACTIVE',
    activatedAt: new Date(),
  });

  // Update User profile details
  await User.findByIdAndUpdate(req.user.id, {
    institutionId: org.id,
    institutionName: org.name,
    roleId: 'role-participant'
  });

  // Increment organization userCount
  org.userCount = (org.userCount || 0) + 1;
  await org.save();

  return sendSuccess(res, { membership: membership.toJSON(), organization: org.toJSON() }, 'Successfully joined organization');
});

module.exports = { listByOrg, listByUser, roleMembers, create, setStatus, activateByInvitation, joinOrg };
