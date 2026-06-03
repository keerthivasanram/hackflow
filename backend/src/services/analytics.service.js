// Analytics service — Stage 14.
// Aggregates platform-wide and per-org metrics from existing collections.
// All queries are point-in-time; no caching. For ~10k events this is fine; if
// scale grows, add a materialized snapshot table + cron.

const {
  Hackathon, Submission, Registration, Team, Organization, Solve, FlagAttempt,
  Score, Judge, IssuedCertificate, BankChallenge, ChallengeAssignment, User,
} = require('../models');
const lifecycle = require('./event-lifecycle.service');

// ── Helpers ────────────────────────────────────────────────────────
function bucketByMonth(rows, dateField = 'createdAt') {
  const buckets = {};
  for (const r of rows) {
    const d = r[dateField] ? new Date(r[dateField]) : null;
    if (!d) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    buckets[key] = (buckets[key] || 0) + 1;
  }
  return Object.entries(buckets)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, value]) => ({ label, value }));
}

function statusCounts(events) {
  const now = new Date();
  const out = {};
  for (const e of events) {
    const eff = lifecycle.effectiveStatus(e, now);
    out[eff] = (out[eff] || 0) + 1;
  }
  return Object.entries(out).map(([label, value]) => ({ label, value }));
}

function topN(records, key, n = 5) {
  const tally = {};
  for (const r of records) {
    const k = r[key] || '—';
    tally[k] = (tally[k] || 0) + 1;
  }
  return Object.entries(tally)
    .sort(([, a], [, b]) => b - a)
    .slice(0, n)
    .map(([label, value]) => ({ label, value }));
}

// ── Platform-wide ──────────────────────────────────────────────────
async function platformAnalytics() {
  const [events, submissions, registrations, users, orgs, solves, attempts, certs, bankCh, assignments] = await Promise.all([
    Hackathon.find({}).lean(),
    Submission.find({}).lean(),
    Registration.find({}).lean(),
    User.find({}).lean(),
    Organization.find({}).lean(),
    Solve.find({}).lean(),
    FlagAttempt.find({}).lean(),
    IssuedCertificate.find({ revoked: { $ne: true } }).lean(),
    BankChallenge.find({ isRetired: { $ne: true } }).lean(),
    ChallengeAssignment.find({}).lean(),
  ]);

  const finalizedSubs = submissions.filter((s) => !s.isDraft);
  const flagSuccessRate = attempts.length
    ? Math.round((attempts.filter((a) => a.isCorrect).length / attempts.length) * 1000) / 10
    : 0;
  const avgBankFreshness = bankCh.length
    ? Math.round(bankCh.reduce((sum, c) => sum + (c.freshnessScore ?? 100), 0) / bankCh.length)
    : 100;

  return {
    // Top-line counters
    totals: {
      events: events.length,
      activeColleges: orgs.filter((o) => o.status === 'ACTIVE').length,
      users: users.length,
      teams: await Team.countDocuments(),
      registrations: registrations.length,
      submissions: finalizedSubs.length,
      solves: solves.length,
      flagAttempts: attempts.length,
      certificatesIssued: certs.length,
      bankChallenges: bankCh.length,
      bankAssignments: assignments.length,
    },
    // Status breakdown using effective status (lifecycle-aware)
    eventStatusBreakdown: statusCounts(events),
    // Trends (last 12 months)
    eventCreationTrend: bucketByMonth(events).slice(-12),
    userGrowthTrend: bucketByMonth(users).slice(-12),
    submissionTrend: bucketByMonth(finalizedSubs, 'submittedAt').slice(-12),
    solveTrend: bucketByMonth(solves, 'solvedAt').slice(-12),
    // Mix
    eventTypeMix: topN(events, 'type', 8),
    popularCategories: topN(bankCh, 'category', 8),
    // Org leaderboard
    topOrgsByEvents: orgs
      .map((o) => ({
        label: o.name || '—',
        value: events.filter((e) => e.institutionId === o.id || e.institutionName === o.name).length,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 8),
    // Anti-cheat signals
    antiCheat: {
      flagSuccessRate,
      rateLimitedTeams: await FlagAttempt.distinct('teamId', {
        attemptedAt: { $gte: new Date(Date.now() - 24 * 3600 * 1000) },
      }).then((ids) => ids.length),
    },
    bankHealth: {
      averageFreshness: avgBankFreshness,
      retiredCount: await BankChallenge.countDocuments({ isRetired: true }),
      mostReusedChallenges: bankCh
        .sort((a, b) => (b.usageCount ?? 0) - (a.usageCount ?? 0))
        .slice(0, 5)
        .map((c) => ({ label: c.title, value: c.usageCount ?? 0 })),
    },
  };
}

// ── Per-organization ───────────────────────────────────────────────
async function orgAnalytics(organizationId) {
  if (!organizationId) return null;
  const [events, members, regs] = await Promise.all([
    Hackathon.find({ institutionId: organizationId }).lean(),
    User.countDocuments({ institutionId: organizationId }),
    Registration.find({ hackathonId: { $in: await Hackathon.find({ institutionId: organizationId }).distinct('_id') } }).lean(),
  ]);

  const eventIds = events.map((e) => e._id);
  const [subs, solves, scores, certs] = await Promise.all([
    Submission.find({ hackathonId: { $in: eventIds } }).lean(),
    Solve.find({ hackathonId: { $in: eventIds } }).lean(),
    Score.find({ submissionId: { $in: await Submission.find({ hackathonId: { $in: eventIds } }).distinct('_id') } }).lean(),
    IssuedCertificate.find({ hackathonId: { $in: eventIds }, revoked: { $ne: true } }).lean(),
  ]);
  const finalizedSubs = subs.filter((s) => !s.isDraft);

  // Funnel: registered → on-team → submitted → scored → certificated
  const registeredUserIds = new Set(regs.map((r) => r.userId).filter(Boolean));
  const submittedTeams = new Set(finalizedSubs.map((s) => s.teamId).filter(Boolean));
  const scoredSubmissionIds = new Set(scores.map((s) => s.submissionId));

  return {
    totals: {
      events: events.length,
      members,
      registrations: regs.length,
      teams: await Team.countDocuments({ hackathonId: { $in: eventIds } }),
      submissions: finalizedSubs.length,
      solves: solves.length,
      certificatesIssued: certs.length,
    },
    eventStatusBreakdown: statusCounts(events),
    funnel: [
      { label: 'Registered', value: registeredUserIds.size },
      { label: 'Submitted', value: submittedTeams.size },
      { label: 'Scored', value: scoredSubmissionIds.size },
      { label: 'Certified', value: new Set(certs.map((c) => c.recipientUserId)).size },
    ],
    eventCreationTrend: bucketByMonth(events).slice(-12),
    submissionTrend: bucketByMonth(finalizedSubs, 'submittedAt').slice(-12),
    solveTrend: bucketByMonth(solves, 'solvedAt').slice(-12),
    topEventsByParticipation: events
      .map((e) => ({
        label: e.title,
        value: regs.filter((r) => r.hackathonId === e._id).length,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5),
    eventTypeMix: topN(events, 'type', 6),
  };
}

module.exports = { platformAnalytics, orgAnalytics };
