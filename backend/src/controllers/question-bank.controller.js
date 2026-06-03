const qb = require('../services/question-bank.service');
const { ApiError } = require('../middleware/errorHandler');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');

// ── Domains ────────────────────────────────────────────────────────
const listDomains = asyncHandler(async (_req, res) => {
  return sendSuccess(res, await qb.listDomains());
});

const createDomain = asyncHandler(async (req, res) => {
  if (!req.body?.name) throw new ApiError('name is required', 400);
  return sendSuccess(res, await qb.createDomain(req.body), 201);
});

const updateDomain = asyncHandler(async (req, res) => {
  const out = await qb.updateDomain(req.params.id, req.body);
  if (!out) throw new ApiError('Domain not found', 404);
  return sendSuccess(res, out);
});

const deleteDomain = asyncHandler(async (req, res) => {
  await qb.deleteDomain(req.params.id);
  return sendSuccess(res, { ok: true });
});

// ── Subdomains ─────────────────────────────────────────────────────
const listSubdomains = asyncHandler(async (req, res) => {
  return sendSuccess(res, await qb.listSubdomains(req.query.domainId));
});

const createSubdomain = asyncHandler(async (req, res) => {
  if (!req.body?.name || !req.body?.domainId) throw new ApiError('name and domainId required', 400);
  return sendSuccess(res, await qb.createSubdomain(req.body), 201);
});

const updateSubdomain = asyncHandler(async (req, res) => {
  const out = await qb.updateSubdomain(req.params.id, req.body);
  if (!out) throw new ApiError('Subdomain not found', 404);
  return sendSuccess(res, out);
});

const deleteSubdomain = asyncHandler(async (req, res) => {
  await qb.deleteSubdomain(req.params.id);
  return sendSuccess(res, { ok: true });
});

// ── Bank challenges ────────────────────────────────────────────────
const listChallenges = asyncHandler(async (req, res) => {
  const out = await qb.listBankChallenges({
    domainId: req.query.domainId,
    subdomainId: req.query.subdomainId,
    difficulty: req.query.difficulty,
    q: req.query.q,
    includeRetired: req.query.includeRetired === 'true',
  });
  return sendSuccess(res, out);
});

const getChallenge = asyncHandler(async (req, res) => {
  const out = await qb.getBankChallenge(req.params.id);
  if (!out) throw new ApiError('Bank challenge not found', 404);
  return sendSuccess(res, out);
});

const createChallenge = asyncHandler(async (req, res) => {
  if (!req.body?.title) throw new ApiError('title is required', 400);
  const payload = {
    ...req.body,
    authorId: req.user?.id,
    authorName: req.user?.name,
  };
  return sendSuccess(res, await qb.createBankChallenge(payload), 201);
});

const updateChallenge = asyncHandler(async (req, res) => {
  const out = await qb.updateBankChallenge(req.params.id, req.body);
  if (!out) throw new ApiError('Bank challenge not found', 404);
  return sendSuccess(res, out);
});

const deleteChallenge = asyncHandler(async (req, res) => {
  await qb.deleteBankChallenge(req.params.id);
  return sendSuccess(res, { ok: true });
});

// ── Rotation / assignment ──────────────────────────────────────────
const suggest = asyncHandler(async (req, res) => {
  const out = await qb.suggestForEvent({
    organizationId: req.query.organizationId,
    domainId: req.query.domainId,
    difficulty: req.query.difficulty,
    count: Number(req.query.count) || 10,
    excludeIds: req.query.exclude ? String(req.query.exclude).split(',') : [],
  });
  return sendSuccess(res, out);
});

const assign = asyncHandler(async (req, res) => {
  const { bankChallengeId, hackathonId, organizationId, pointsOverride, flagOverride } = req.body || {};
  if (!bankChallengeId || !hackathonId) throw new ApiError('bankChallengeId and hackathonId required', 400);
  const out = await qb.assignToEvent({
    bankChallengeId,
    hackathonId,
    organizationId,
    pointsOverride,
    flagOverride,
    assignedById: req.user?.id,
    assignedByName: req.user?.name,
  });
  return sendSuccess(res, out, 201);
});

const listAssignments = asyncHandler(async (req, res) => {
  return sendSuccess(res, await qb.listAssignments({
    hackathonId: req.query.hackathonId,
    organizationId: req.query.organizationId,
  }));
});

const unassign = asyncHandler(async (req, res) => {
  await qb.unassign(req.params.id);
  return sendSuccess(res, { ok: true });
});

const stats = asyncHandler(async (_req, res) => {
  return sendSuccess(res, await qb.bankStats());
});

module.exports = {
  listDomains, createDomain, updateDomain, deleteDomain,
  listSubdomains, createSubdomain, updateSubdomain, deleteSubdomain,
  listChallenges, getChallenge, createChallenge, updateChallenge, deleteChallenge,
  suggest, assign, listAssignments, unassign, stats,
};
