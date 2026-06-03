const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { EventInviteLink, OrganizationMembership, User, Hackathon, Judge } = require('../models');
const { ROLE_PERMISSIONS } = require('../rbac/catalog');
const config = require('../config/env');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const lifecycle = require('../services/event-lifecycle.service');

const signToken = (id) => jwt.sign({ id }, config.jwt.secret, { expiresIn: config.jwt.expiresIn });
function makeToken() { return `evt_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`; }

function isUsable(link) {
  if (!link || !link.isActive) return false;
  if (link.expiresAt && new Date(link.expiresAt) < new Date()) return false;
  if (link.maxUses != null && link.usedCount >= link.maxUses) return false;
  return true;
}

// Stage 7 — additionally block invites for archived/rejected events so stale
// links can't grant access to closed events.
async function checkUsable(link) {
  if (!isUsable(link)) return { usable: false, reason: 'expired or revoked' };
  if (!link.eventId) return { usable: true };
  const event = await Hackathon.findById(link.eventId).lean();
  if (!event) return { usable: false, reason: 'event no longer exists' };
  const eff = lifecycle.effectiveStatus(event);
  if (eff === 'ARCHIVED' || eff === 'REJECTED') {
    return { usable: false, reason: `event is ${eff.toLowerCase()}` };
  }
  return { usable: true };
}

// POST /events/:eventId/invite-links
const create = asyncHandler(async (req, res) => {
  const b = req.body;
  const days = b.expiresInDays || 7;
  const kind = ['PARTICIPANT', 'JUDGE', 'SPONSOR'].includes(b.kind) ? b.kind : 'PARTICIPANT';
  // Only deactivate prior links of the SAME kind — an event can have one of each
  // (participant + judge + sponsor) live concurrently.
  await EventInviteLink.updateMany(
    { eventId: req.params.eventId, kind, isActive: true },
    { isActive: false },
  );
  const link = await EventInviteLink.create({
    token: makeToken(), eventId: req.params.eventId, eventTitle: b.eventTitle,
    institutionId: b.institutionId, institutionName: b.institutionName,
    createdById: b.createdById, createdByName: b.createdByName,
    expiresAt: new Date(Date.now() + days * 24 * 3600 * 1000),
    maxUses: b.maxUses, usedCount: 0, isActive: true, kind,
  });
  // Only the PARTICIPANT kind drives the Hackathon's primary invite token (kept
  // for backward compat with the existing accessMode=INVITE_LINK plumbing).
  if (kind === 'PARTICIPANT') {
    await Hackathon.findByIdAndUpdate(req.params.eventId, { eventInviteToken: link.token });
  }
  return sendSuccess(res, link.toJSON(), 'Invite link created', 201);
});

// GET /event-invites/:token  (public)
const getByToken = asyncHandler(async (req, res) => {
  const link = await EventInviteLink.findOne({ token: req.params.token });
  if (!link) return sendSuccess(res, null);
  const { usable, reason } = await checkUsable(link);
  if (!usable) {
    // Still return the link metadata so the public page can show a helpful
    // "this link is no longer valid because …" message.
    return sendSuccess(res, { ...link.toJSON(), unusableReason: reason });
  }
  return sendSuccess(res, link.toJSON());
});

// POST /event-invites/:token/accept  (public) → { user, token }
// Behavior by kind:
//   PARTICIPANT — creates a participant + org membership (existing behavior).
//   JUDGE       — creates a user with role=JUDGE + Judge assignment for the event.
//   SPONSOR     — creates a user with role=PARTICIPANT + sponsor membership flag.
const accept = asyncHandler(async (req, res) => {
  const { name, username, password, email } = req.body;
  const link = await EventInviteLink.findOne({ token: req.params.token });
  if (!link) throw new ApiError('Event invite not found.', 404);
  const { usable, reason } = await checkUsable(link);
  if (!usable) throw new ApiError(`Event invite is no longer usable (${reason}).`, 400);

  const kind = link.kind || 'PARTICIPANT';
  const userEmail = email || `${(username || 'user').toLowerCase()}@hackflow.local`;
  const hashed = await bcrypt.hash(password || crypto.randomBytes(16).toString('hex'), 12);

  // Role mapping by kind.
  const ROLE_BY_KIND = {
    PARTICIPANT: { legacy: 'PARTICIPANT', roleKey: 'PARTICIPANT', roleName: 'Participant', roleId: 'role-participant' },
    JUDGE: { legacy: 'JUDGE', roleKey: 'FACULTY_JUDGE', roleName: 'Judge', roleId: 'role-faculty_judge' },
    SPONSOR: { legacy: 'PARTICIPANT', roleKey: 'SPONSOR', roleName: 'Sponsor', roleId: 'role-sponsor' },
  };
  const r = ROLE_BY_KIND[kind];

  const user = await User.create({
    name, username, email: userEmail, password: hashed,
    role: r.legacy, roleKey: r.roleKey, isVerified: true,
    institutionId: link.institutionId, institutionName: link.institutionName,
  });

  const membership = await OrganizationMembership.create({
    userId: user.id, userName: name, userEmail,
    organizationId: link.institutionId, organizationName: link.institutionName,
    roleId: r.roleId, roleKey: r.roleKey, roleName: r.roleName,
    scope: kind === 'JUDGE' ? 'EVENT' : 'ORG',
    status: 'ACTIVE', activatedAt: new Date(), invitedById: link.createdById,
  });

  // Judge kind also gets a Judge assignment for the specific event.
  if (kind === 'JUDGE' && link.eventId) {
    await Judge.create({
      _id: crypto.randomBytes(8).toString('hex'),
      userId: user.id, hackathonId: link.eventId,
      user: { id: user.id, name, email: userEmail },
      hackathon: { id: link.eventId, title: link.eventTitle },
    });
  }

  link.usedCount += 1;
  await link.save();

  const userResponse = {
    ...user.toJSON(),
    permissions: ROLE_PERMISSIONS[r.roleKey] || ROLE_PERMISSIONS.PARTICIPANT,
    roleRef: { id: r.roleId, key: r.roleKey, name: r.roleName, isSystem: true, priority: 40 },
    institution: { id: link.institutionId, name: link.institutionName, slug: '', type: 'COLLEGE' },
    memberships: [membership.toJSON()],
  };
  return sendSuccess(res, { user: userResponse, token: signToken(user.id), kind }, 'Joined event');
});

// PATCH /event-invites/:id/revoke
const revoke = asyncHandler(async (req, res) => {
  const link = await EventInviteLink.findByIdAndUpdate(req.params.id, { isActive: false });
  if (link) {
    await Hackathon.findByIdAndUpdate(link.eventId, { $unset: { eventInviteToken: 1 } });
  }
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
