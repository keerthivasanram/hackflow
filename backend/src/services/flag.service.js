// Flag service — hashes flags and runs the submission pipeline.
// Plaintext flags never appear in any persistent store.

const crypto = require('crypto');
const {
  Challenge, Solve, FlagAttempt, HintReveal, Team, ActivityEntry, Hackathon, Notification,
} = require('../models');
const lifecycle = require('./event-lifecycle.service');

const PEPPER = process.env.FLAG_PEPPER || 'hackflow-dev-pepper-change-me';

// Hash a flag with a static pepper. Constant-time on compare via timingSafeEqual.
function hashFlag(flag) {
  return crypto.createHash('sha256').update(String(flag) + PEPPER).digest('hex');
}

function flagMatches(submitted, hash) {
  if (!hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const got = Buffer.from(hashFlag(submitted), 'hex');
  if (expected.length !== got.length) return false;
  return crypto.timingSafeEqual(expected, got);
}

// ── Anti-cheat configuration ────────────────────────────────────────
const RATE_LIMIT_WINDOW_SEC = 60;
const RATE_LIMIT_ATTEMPTS = 5;
// If the same flag string is submitted by >=N distinct teams within W seconds,
// it's likely shared. We don't block — we record + flag for human review.
const SHARE_DETECT_WINDOW_SEC = 600;
const SHARE_DETECT_TEAM_THRESHOLD = 3;

async function isRateLimited(teamId, challengeId) {
  const since = new Date(Date.now() - RATE_LIMIT_WINDOW_SEC * 1000);
  const count = await FlagAttempt.countDocuments({
    teamId,
    challengeId,
    attemptedAt: { $gte: since },
  });
  return count >= RATE_LIMIT_ATTEMPTS;
}

// Quick share-detect heuristic: same submittedFlag string across many teams recently.
async function maybeFlagShare({ hackathonId, challengeId, submittedFlag }) {
  if (!submittedFlag) return null;
  const since = new Date(Date.now() - SHARE_DETECT_WINDOW_SEC * 1000);
  const distinct = await FlagAttempt.distinct('teamId', {
    hackathonId,
    challengeId,
    submittedFlag,
    attemptedAt: { $gte: since },
  });
  if (distinct.length >= SHARE_DETECT_TEAM_THRESHOLD) {
    await ActivityEntry.create({
      _id: crypto.randomBytes(8).toString('hex'),
      organizationId: '',
      actorId: 'system',
      actorName: 'Anti-cheat',
      action: `Potential flag share — same string from ${distinct.length} teams`,
      targetType: 'challenge',
      targetId: challengeId,
      metadata: { submittedFlag, teamIds: distinct },
    });
  }
  return distinct.length;
}

// Main pipeline: validate event is ACTIVE, check rate limit, hash-compare, record.
async function submitFlag({ challengeId, teamId, userId, userName, submittedFlag, ipAddress, userAgent }) {
  const challenge = await Challenge.findById(challengeId);
  if (!challenge) {
    const err = new Error('Challenge not found');
    err.status = 404;
    throw err;
  }
  if (!challenge.isReleased) {
    const err = new Error('Challenge has not been released yet.');
    err.status = 409;
    throw err;
  }

  // Event lifecycle gate — only ACTIVE accepts new flag submissions.
  const event = await Hackathon.findById(challenge.hackathonId).lean();
  if (event) {
    const eff = lifecycle.effectiveStatus(event);
    if (eff !== 'ACTIVE') {
      const err = new Error(`Flag submission is closed for this event (status: ${eff}).`);
      err.status = 409;
      throw err;
    }
  }

  if (!teamId) {
    const err = new Error('You must be on a registered team to submit a flag.');
    err.status = 403;
    throw err;
  }

  // Rate limit
  if (await isRateLimited(teamId, challengeId)) {
    const err = new Error(`Rate limit: max ${RATE_LIMIT_ATTEMPTS} attempts per ${RATE_LIMIT_WINDOW_SEC}s.`);
    err.status = 429;
    throw err;
  }

  // Already solved?
  const existingSolve = await Solve.findOne({ teamId, challengeId });
  if (existingSolve) {
    return {
      isCorrect: true,
      alreadySolved: true,
      message: 'Your team has already captured this flag.',
      pointsAwarded: existingSolve.points,
    };
  }

  const isCorrect = flagMatches(submittedFlag, challenge.flagHash);

  // Always record the attempt.
  await FlagAttempt.create({
    _id: crypto.randomBytes(8).toString('hex'),
    hackathonId: challenge.hackathonId,
    challengeId,
    teamId,
    userId,
    submittedFlag,
    isCorrect,
    ipAddress,
    userAgent,
  });

  if (!isCorrect) {
    // Run share-detect on incorrect submissions too — sharing happens both ways.
    await maybeFlagShare({ hackathonId: challenge.hackathonId, challengeId, submittedFlag });
    return { isCorrect: false, message: 'Wrong flag. Try again.' };
  }

  // Correct! Tally hint deductions.
  const hintReveals = await HintReveal.find({ teamId, challengeId });
  const hintCostsDeducted = hintReveals.reduce((sum, h) => sum + (h.pointCost ?? 0), 0);
  const points = Math.max(0, (challenge.basePoints ?? 0) - hintCostsDeducted);

  // First-blood detection — only if no prior solve exists for this challenge.
  const priorSolves = await Solve.countDocuments({ challengeId });
  const isFirstBlood = priorSolves === 0;

  const team = await Team.findById(teamId).lean();

  await Solve.create({
    _id: crypto.randomBytes(8).toString('hex'),
    hackathonId: challenge.hackathonId,
    challengeId,
    teamId,
    teamName: team?.name,
    userId,
    userName,
    points,
    hintCostsDeducted,
    isFirstBlood,
  });

  // Update challenge counters + first-blood pointer.
  const update = { $inc: { solveCount: 1 } };
  if (isFirstBlood) {
    update.$set = { firstBloodTeamId: teamId, firstBloodAt: new Date() };
  }
  await Challenge.updateOne({ _id: challengeId }, update);

  // Activity feed + notifications
  await ActivityEntry.create({
    _id: crypto.randomBytes(8).toString('hex'),
    organizationId: event?.institutionId || '',
    actorId: userId,
    actorName: userName,
    action: isFirstBlood
      ? `🩸 First blood: ${team?.name ?? 'A team'} captured "${challenge.title}"`
      : `${team?.name ?? 'A team'} captured "${challenge.title}" (+${points} pts)`,
    targetType: 'challenge',
    targetId: challengeId,
    metadata: { teamId, points, isFirstBlood },
  });

  if (isFirstBlood && team?.leaderId) {
    // Notify the leader; the participant UI's poll picks it up.
    await Notification.create({
      _id: crypto.randomBytes(8).toString('hex'),
      userId: team.leaderId,
      type: 'FIRST_BLOOD',
      message: `🩸 First blood on "${challenge.title}" — +${points} pts`,
      metadata: { challengeId, teamId },
    });
  }

  return {
    isCorrect: true,
    message: isFirstBlood ? 'First blood! 🩸' : 'Flag captured.',
    pointsAwarded: points,
    isFirstBlood,
  };
}

// ── Hint reveal ─────────────────────────────────────────────────────
async function revealHint({ hintId, teamId, userId }) {
  // Find the challenge that owns this hint.
  const challenge = await Challenge.findOne({ 'hints.id': hintId });
  if (!challenge) {
    const err = new Error('Hint not found');
    err.status = 404;
    throw err;
  }
  const hint = (challenge.hints || []).find((h) => h.id === hintId);
  if (!hint) {
    const err = new Error('Hint not found');
    err.status = 404;
    throw err;
  }

  // One reveal per team — idempotent on retry.
  const existing = await HintReveal.findOne({ teamId, challengeId: challenge._id, hintId });
  if (existing) {
    return { ...hint, revealed: true, alreadyRevealed: true };
  }
  await HintReveal.create({
    _id: crypto.randomBytes(8).toString('hex'),
    hackathonId: challenge.hackathonId,
    challengeId: challenge._id,
    hintId,
    teamId,
    userId,
    pointCost: hint.pointCost ?? 0,
  });
  return { ...hint, revealed: true, challengeId: challenge._id };
}

// ── Leaderboard aggregation ────────────────────────────────────────
async function ctfLeaderboard(hackathonId) {
  const pipeline = [
    { $match: { hackathonId } },
    {
      $group: {
        _id: '$teamId',
        teamName: { $first: '$teamName' },
        totalPoints: { $sum: '$points' },
        solveCount: { $sum: 1 },
        firstBloods: { $sum: { $cond: ['$isFirstBlood', 1, 0] } },
        lastSolveAt: { $max: '$solvedAt' },
      },
    },
    { $sort: { totalPoints: -1, lastSolveAt: 1 } },     // ties broken by who got there first
  ];
  const rows = await Solve.aggregate(pipeline);
  return rows.map((r, i) => ({
    rank: i + 1,
    teamId: r._id,
    teamName: r.teamName,
    totalPoints: r.totalPoints,
    solveCount: r.solveCount,
    firstBloods: r.firstBloods,
    lastSolveAt: r.lastSolveAt,
  }));
}

async function recentSolves(hackathonId, limit = 20) {
  const rows = await Solve.find({ hackathonId }).sort({ solvedAt: -1 }).limit(limit).lean();
  return rows.map((r) => ({ ...r, id: r._id }));
}

// ── Helpers used elsewhere ─────────────────────────────────────────
async function solvedChallengeIdsForTeam(teamId, hackathonId) {
  if (!teamId) return [];
  const rows = await Solve.find({ teamId, ...(hackathonId ? { hackathonId } : {}) }).select('challengeId').lean();
  return rows.map((r) => r.challengeId);
}

async function revealedHintsForTeam(teamId, challengeId) {
  if (!teamId) return [];
  const rows = await HintReveal.find({ teamId, challengeId }).select('hintId').lean();
  return rows.map((r) => r.hintId);
}

module.exports = {
  hashFlag,
  flagMatches,
  submitFlag,
  revealHint,
  ctfLeaderboard,
  recentSolves,
  solvedChallengeIdsForTeam,
  revealedHintsForTeam,
  RATE_LIMIT_ATTEMPTS,
  RATE_LIMIT_WINDOW_SEC,
};
