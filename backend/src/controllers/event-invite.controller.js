const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { EventInviteLink, OrganizationMembership, User } = require('../models');
const { ROLE_PERMISSIONS } = require('../rbac/catalog');
const config = require('../config/env');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

const signToken = (id) => jwt.sign({ id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
function makeToken() { return `evt_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`; }

function isUsable(link) {
  if (!link || !link.isActive) return false;
  if (link.expiresAt && new Date(link.expiresAt) < new Date()) return false;
  if (link.maxUses != null && link.usedCount >= link.maxUses) return false;
  return true;
}

// POST /events/:eventId/invite-links
const create = asyncHandler(async (req, res) => {
  const b = req.body;
  const days = b.expiresInDays || 7;
  // Deactivate prior active links for this event
  await EventInviteLink.updateMany({ eventId: req.params.eventId, isActive: true }, { isActive: false });
  const link = await EventInviteLink.create({
    token: makeToken(), eventId: req.params.eventId, eventTitle: b.eventTitle,
    institutionId: b.institutionId, institutionName: b.institutionName,
    createdById: b.createdById, createdByName: b.createdByName,
    expiresAt: new Date(Date.now() + days * 24 * 3600 * 1000), maxUses: b.maxUses, usedCount: 0, isActive: true,
  });
  return sendSuccess(res, link.toJSON(), 'Invite link created', 201);
});

// GET /event-invites/:token  (public)
const getByToken = asyncHandler(async (req, res) => {
  const link = await EventInviteLink.findOne({ token: req.params.token });
  return sendSuccess(res, isUsable(link) ? link.toJSON() : null);
});

// POST /event-invites/:token/accept  (public) → { user, token }
const accept = asyncHandler(async (req, res) => {
  const { name, username, password, email } = req.body;
  const link = await EventInviteLink.findOne({ token: req.params.token });
  if (!isUsable(link)) throw new ApiError('Event invite not found, expired, or revoked', 400);

  const userEmail = email || `${(username || 'user').toLowerCase()}@hackflow.local`;
  const hashed = await bcrypt.hash(password || Math.random().toString(36), 12);
  const user = await User.create({
    name, username, email: userEmail, password: hashed, role: 'PARTICIPANT', isVerified: true,
    institutionId: link.institutionId, institutionName: link.institutionName,
  });

  const membership = await OrganizationMembership.create({
    userId: user.id, userName: name, userEmail,
    organizationId: link.institutionId, organizationName: link.institutionName,
    roleId: 'role-participant', roleKey: 'PARTICIPANT', roleName: 'Participant',
    status: 'ACTIVE', activatedAt: new Date(), invitedById: link.createdById,
  });

  link.usedCount += 1;
  await link.save();

  const userResponse = {
    ...user.toJSON(),
    permissions: ROLE_PERMISSIONS.PARTICIPANT,
    roleRef: { id: 'role-participant', key: 'PARTICIPANT', name: 'Participant', isSystem: true, priority: 40 },
    institution: { id: link.institutionId, name: link.institutionName, slug: '', type: 'COLLEGE' },
    memberships: [membership.toJSON()],
  };
  return sendSuccess(res, { user: userResponse, token: signToken(user.id) }, 'Joined event');
});

// PATCH /event-invites/:id/revoke
const revoke = asyncHandler(async (req, res) => {
  await EventInviteLink.findByIdAndUpdate(req.params.id, { isActive: false });
  return sendSuccess(res, {});
});

// GET /events/:eventId/invite-links
const listForEvent = asyncHandler(async (req, res) => {
  const data = await EventInviteLink.find({ eventId: req.params.eventId }).sort({ createdAt: -1 });
  return sendSuccess(res, data.map((l) => l.toJSON()));
});

// GET /institutions/:institutionId/event-invites
const listForOrg = asyncHandler(async (req, res) => {
  const data = await EventInviteLink.find({ institutionId: req.params.institutionId }).sort({ createdAt: -1 });
  return sendSuccess(res, data.map((l) => l.toJSON()));
});

module.exports = { create, getByToken, accept, revoke, listForEvent, listForOrg };
