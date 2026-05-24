const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Invitation, OrganizationMembership, User, ManagedRole } = require('../models');
const { SYSTEM_ROLES, ROLE_PERMISSIONS } = require('../rbac/catalog');
const config = require('../config/env');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const signToken = (id) => jwt.sign({ id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
function makeToken() { return `inv_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`; }

async function resolvePermissions(roleKey, roleId, institutionId) {
  if (roleId) {
    const custom = await ManagedRole.findById(roleId);
    if (custom) return custom.permissions;
  }
  return ROLE_PERMISSIONS[roleKey] || ROLE_PERMISSIONS.PARTICIPANT;
}

function roleRefFor(roleKey, roleId, roleName) {
  const sys = SYSTEM_ROLES.find((r) => r.key === roleKey);
  return { id: roleId, key: roleKey, name: roleName || (sys && sys.name) || 'Member', isSystem: !!sys, priority: sys ? sys.priority : 40 };
}

// POST /invitations
const create = asyncHandler(async (req, res) => {
  const b = req.body;
  const token = makeToken();
  const invite = await Invitation.create({
    token, email: b.email, institutionId: b.institutionId, institutionName: b.institutionName,
    roleId: b.roleId, roleKey: b.roleKey || 'PARTICIPANT', roleName: b.roleName, kind: b.kind,
    invitedById: b.invitedById, invitedByName: b.invitedByName, status: 'PENDING',
    expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000),
  });
  // Open an INVITED membership tied to this invite
  await OrganizationMembership.create({
    userId: `pending:${b.email}`, userEmail: b.email,
    organizationId: b.institutionId, organizationName: b.institutionName,
    roleId: b.roleId, roleKey: b.roleKey || 'PARTICIPANT', roleName: b.roleName,
    status: 'INVITED', invitedById: b.invitedById, invitationId: invite.id,
  });
  return sendSuccess(res, invite.toJSON(), 'Invitation created', 201);
});

// GET /invitations/:token  (public)
const getByToken = asyncHandler(async (req, res) => {
  const invite = await Invitation.findOne({ token: req.params.token });
  return sendSuccess(res, invite ? invite.toJSON() : null);
});

// POST /invitations/:token/accept  (public) → { user, token }
const accept = asyncHandler(async (req, res) => {
  const { name, username, password } = req.body;
  const invite = await Invitation.findOne({ token: req.params.token });
  if (!invite) throw new ApiError('Invitation not found or expired', 404);
  if (invite.status === 'ACCEPTED') throw new ApiError('Invitation already used', 409);

  const isAdmin = invite.kind === 'ORG_ADMIN';
  const roleKey = invite.roleKey || (isAdmin ? 'INSTITUTION_HOD' : 'PARTICIPANT');
  const hashed = await bcrypt.hash(password || Math.random().toString(36), 12);

  const user = await User.create({
    name, username, email: invite.email, password: hashed,
    role: isAdmin ? 'ADMIN' : 'PARTICIPANT', isVerified: true,
    institutionId: invite.institutionId, institutionName: invite.institutionName, roleId: invite.roleId,
  });

  invite.status = 'ACCEPTED';
  invite.acceptedAt = new Date();
  await invite.save();

  // Activate the membership tied to this invite (or create one)
  let membership = await OrganizationMembership.findOne({ invitationId: invite.id });
  if (membership) {
    membership.status = 'ACTIVE'; membership.activatedAt = new Date();
    membership.userId = user.id; membership.userName = name; membership.userEmail = invite.email;
    await membership.save();
  } else {
    membership = await OrganizationMembership.create({
      userId: user.id, userName: name, userEmail: invite.email,
      organizationId: invite.institutionId, organizationName: invite.institutionName,
      roleId: invite.roleId, roleKey, roleName: invite.roleName, status: 'ACTIVE', activatedAt: new Date(),
    });
  }

  const permissions = await resolvePermissions(roleKey, invite.roleId, invite.institutionId);
  const userResponse = {
    ...user.toJSON(),
    permissions,
    roleRef: roleRefFor(roleKey, invite.roleId, invite.roleName),
    institution: invite.institutionId ? { id: invite.institutionId, name: invite.institutionName || 'Organization', slug: '', type: 'COLLEGE' } : undefined,
    memberships: [membership.toJSON()],
  };
  return sendSuccess(res, { user: userResponse, token: signToken(user.id) }, 'Invitation accepted');
});

// GET /invitations?institutionId=
const list = asyncHandler(async (req, res) => {
  const q = {};
  if (req.query.institutionId) q.institutionId = req.query.institutionId;
  const data = await Invitation.find(q).sort({ createdAt: -1 });
  return sendSuccess(res, data.map((i) => i.toJSON()));
});

// DELETE /invitations/:id
const revoke = asyncHandler(async (req, res) => {
  await Invitation.findByIdAndDelete(req.params.id);
  return sendSuccess(res, {});
});

module.exports = { create, getByToken, accept, list, revoke };
