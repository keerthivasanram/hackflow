// Question Bank service — central CRUD + rotation engine.
// Curated by platform team. Orgs consume via assignments (never see the bank).

const crypto = require('crypto');
const {
  Domain, Subdomain, BankChallenge, ChallengeAssignment, Challenge,
} = require('../models');

// Default reuse lock for an org once a bank challenge ships to one of its events.
const ORG_REUSE_LOCK_DAYS = 90;
// How fast freshness recovers per day since last use (linear).
const FRESHNESS_RECOVERY_PER_DAY = 1.5;
// Penalty applied on each use (clamped at 0).
const FRESHNESS_USE_PENALTY = 35;

function genId() {
  return crypto.randomBytes(8).toString('hex');
}

function rotateFlag(templateFlag) {
  // Replace the inside of HACKFLOW{...} with a short random token so the same
  // bank entry can be assigned to many events without leak.
  const token = crypto.randomBytes(6).toString('hex');
  if (!templateFlag) return `HACKFLOW{${token}}`;
  const match = templateFlag.match(/^(.*?)\{([^}]*)\}(.*)$/);
  if (!match) return `${templateFlag}_${token}`;
  return `${match[1]}{${token}}${match[3]}`;
}

function currentFreshness(doc) {
  const stored = doc.freshnessScore ?? 100;
  if (!doc.lastUsedAt) return stored;
  const daysSince = (Date.now() - new Date(doc.lastUsedAt).getTime()) / 86400000;
  const recovered = Math.min(100, stored + daysSince * FRESHNESS_RECOVERY_PER_DAY);
  return Math.round(recovered);
}

// ── Domain CRUD ────────────────────────────────────────────────────
async function listDomains() {
  const domains = await Domain.find().sort({ order: 1, name: 1 }).lean();
  return domains.map((d) => ({ ...d, id: d._id }));
}

async function createDomain(payload) {
  const doc = await Domain.create({ _id: genId(), ...payload });
  return doc.toJSON();
}

async function updateDomain(id, payload) {
  const doc = await Domain.findByIdAndUpdate(id, payload, { new: true });
  return doc?.toJSON() ?? null;
}

async function deleteDomain(id) {
  await Domain.findByIdAndDelete(id);
  await Subdomain.deleteMany({ domainId: id });
}

// ── Subdomain CRUD ─────────────────────────────────────────────────
async function listSubdomains(domainId) {
  const q = domainId ? { domainId } : {};
  const subs = await Subdomain.find(q).sort({ order: 1, name: 1 }).lean();
  return subs.map((s) => ({ ...s, id: s._id }));
}

async function createSubdomain(payload) {
  const doc = await Subdomain.create({ _id: genId(), ...payload });
  return doc.toJSON();
}

async function updateSubdomain(id, payload) {
  const doc = await Subdomain.findByIdAndUpdate(id, payload, { new: true });
  return doc?.toJSON() ?? null;
}

async function deleteSubdomain(id) {
  await Subdomain.findByIdAndDelete(id);
}

// ── BankChallenge CRUD ─────────────────────────────────────────────
async function listBankChallenges({ domainId, subdomainId, difficulty, q, includeRetired } = {}) {
  const filter = {};
  if (domainId) filter.domainId = domainId;
  if (subdomainId) filter.subdomainId = subdomainId;
  if (difficulty) filter.difficulty = difficulty;
  if (!includeRetired) filter.isRetired = { $ne: true };
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: rx }, { tags: rx }];
  }
  const rows = await BankChallenge.find(filter).sort({ updatedAt: -1 }).lean();
  return rows.map((r) => ({
    ...r,
    id: r._id,
    freshnessScore: currentFreshness(r),
  }));
}

async function getBankChallenge(id) {
  const doc = await BankChallenge.findById(id).lean();
  if (!doc) return null;
  return { ...doc, id: doc._id, freshnessScore: currentFreshness(doc) };
}

async function createBankChallenge(payload) {
  const doc = await BankChallenge.create({ _id: genId(), ...payload });
  if (payload.domainId) {
    await Domain.findByIdAndUpdate(payload.domainId, { $inc: { challengeCount: 1 } });
  }
  if (payload.subdomainId) {
    await Subdomain.findByIdAndUpdate(payload.subdomainId, { $inc: { challengeCount: 1 } });
  }
  return doc.toJSON();
}

async function updateBankChallenge(id, payload) {
  const doc = await BankChallenge.findByIdAndUpdate(id, payload, { new: true });
  return doc?.toJSON() ?? null;
}

async function deleteBankChallenge(id) {
  const doc = await BankChallenge.findById(id);
  if (!doc) return;
  if (doc.domainId) {
    await Domain.findByIdAndUpdate(doc.domainId, { $inc: { challengeCount: -1 } });
  }
  if (doc.subdomainId) {
    await Subdomain.findByIdAndUpdate(doc.subdomainId, { $inc: { challengeCount: -1 } });
  }
  await BankChallenge.findByIdAndDelete(id);
}

// ── Rotation engine ────────────────────────────────────────────────
// Suggest N fresh candidates for an event, excluding ones used by the same org
// in the reuse window, respecting per-challenge reuseLockUntil.
async function suggestForEvent({ organizationId, domainId, difficulty, count = 10, excludeIds = [] }) {
  const filter = { isRetired: { $ne: true } };
  if (domainId) filter.domainId = domainId;
  if (difficulty) filter.difficulty = difficulty;
  if (organizationId) filter.usedByOrgIds = { $ne: organizationId };
  if (excludeIds.length) filter._id = { $nin: excludeIds };
  const now = new Date();
  filter.$or = [{ reuseLockUntil: { $exists: false } }, { reuseLockUntil: null }, { reuseLockUntil: { $lte: now } }];
  const rows = await BankChallenge.find(filter).lean();
  const scored = rows.map((r) => ({ ...r, id: r._id, freshnessScore: currentFreshness(r) }));
  scored.sort((a, b) => b.freshnessScore - a.freshnessScore);
  return scored.slice(0, count);
}

// Assign a bank challenge to an event — creates a ChallengeAssignment row, a
// per-event Challenge row (with rotated flag), and applies the freshness penalty.
async function assignToEvent({ bankChallengeId, hackathonId, organizationId, assignedById, assignedByName, pointsOverride, flagOverride }) {
  const bank = await BankChallenge.findById(bankChallengeId);
  if (!bank) throw new Error('Bank challenge not found');

  const rotatedFlag = flagOverride || rotateFlag(bank.templateFlag || bank.flagFormat);
  const points = pointsOverride ?? bank.basePoints;
  const { hashFlag } = require('./flag.service');

  const assignmentId = genId();
  await ChallengeAssignment.create({
    _id: assignmentId,
    bankChallengeId,
    hackathonId,
    organizationId,
    assignedById,
    assignedByName,
    pointsOverride: points,
    flagOverride: rotatedFlag,
    bankChallengeTitle: bank.title,
    bankChallengeCategory: bank.category,
    bankChallengeDifficulty: bank.difficulty,
  });

  // Materialize a per-event Challenge instance. Store the hash, never the flag.
  const challengeId = genId();
  await Challenge.create({
    _id: challengeId,
    hackathonId,
    title: bank.title,
    description: bank.description,
    category: bank.category,
    difficulty: bank.difficulty,
    basePoints: points,
    currentPoints: points,
    flagFormat: 'HACKFLOW{...}',          // public hint only — never the real flag
    flagHash: hashFlag(rotatedFlag),
    attachmentUrls: bank.attachmentUrls,
    hints: bank.hints,
    authorId: bank.authorId,
    bankChallengeId,
    assignmentId,
    isReleased: false,
  });

  // Apply freshness penalty + bookkeeping.
  const reuseLockUntil = new Date(Date.now() + ORG_REUSE_LOCK_DAYS * 86400000);
  const newFreshness = Math.max(0, (bank.freshnessScore ?? 100) - FRESHNESS_USE_PENALTY);
  await BankChallenge.findByIdAndUpdate(bankChallengeId, {
    $set: { freshnessScore: newFreshness, lastUsedAt: new Date(), reuseLockUntil },
    $inc: { usageCount: 1 },
    $addToSet: { usedByOrgIds: organizationId },
  });

  return { assignmentId, challengeId, flagAssigned: rotatedFlag, points };
}

async function listAssignments({ hackathonId, organizationId } = {}) {
  const filter = {};
  if (hackathonId) filter.hackathonId = hackathonId;
  if (organizationId) filter.organizationId = organizationId;
  const rows = await ChallengeAssignment.find(filter).sort({ createdAt: -1 }).lean();
  return rows.map((r) => ({ ...r, id: r._id }));
}

async function unassign(assignmentId) {
  const a = await ChallengeAssignment.findById(assignmentId);
  if (!a) return;
  await Challenge.deleteMany({ assignmentId });
  await ChallengeAssignment.findByIdAndDelete(assignmentId);
}

// Aggregate stats for the platform admin overview card.
async function bankStats() {
  const [domainCount, challengeCount, retired, assignmentCount, avgFresh] = await Promise.all([
    Domain.countDocuments(),
    BankChallenge.countDocuments({ isRetired: { $ne: true } }),
    BankChallenge.countDocuments({ isRetired: true }),
    ChallengeAssignment.countDocuments(),
    BankChallenge.aggregate([
      { $match: { isRetired: { $ne: true } } },
      { $group: { _id: null, avg: { $avg: '$freshnessScore' } } },
    ]),
  ]);
  return {
    domainCount,
    challengeCount,
    retiredCount: retired,
    assignmentCount,
    averageFreshness: Math.round(avgFresh?.[0]?.avg ?? 0),
  };
}

module.exports = {
  listDomains, createDomain, updateDomain, deleteDomain,
  listSubdomains, createSubdomain, updateSubdomain, deleteSubdomain,
  listBankChallenges, getBankChallenge, createBankChallenge, updateBankChallenge, deleteBankChallenge,
  suggestForEvent, assignToEvent, listAssignments, unassign, bankStats,
  rotateFlag, currentFreshness,
};
