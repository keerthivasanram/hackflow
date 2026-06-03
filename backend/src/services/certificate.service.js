// Certificate service — eligibility, issuance, public verification.
// Records are frozen at issue time (body text, signatory, accent color) so later
// template edits don't retroactively alter what a recipient/verifier sees.

const crypto = require('crypto');
const {
  Hackathon, Submission, Team, Registration, Judge, User,
  CertificateTemplate, IssuedCertificate,
} = require('../models');
const lifecycle = require('./event-lifecycle.service');

const ORDINAL = (n) => ({ 1: '1st', 2: '2nd', 3: '3rd' }[n] || `${n}th`);

function makeCode() {
  // 12 hex chars = ~48 bits of entropy. Short enough to share, long enough to be unguessable.
  return crypto.randomBytes(6).toString('hex').toUpperCase();
}

function renderBody(template, vars) {
  if (!template) return '';
  return template.replace(/{{(\w+)}}/g, (_, k) => (vars[k] ?? ''));
}

// ── Templates ─────────────────────────────────────────────────────
async function getTemplate(hackathonId) {
  const t = await CertificateTemplate.findOne({ hackathonId }).lean();
  return t ? { ...t, id: t._id } : null;
}

async function upsertTemplate(hackathonId, payload) {
  const t = await CertificateTemplate.findOneAndUpdate(
    { hackathonId },
    { $set: { hackathonId, ...payload } },
    { upsert: true, new: true },
  );
  return t.toJSON();
}

// ── Eligibility ───────────────────────────────────────────────────
// Returns a list of pending recipients with the kind they qualify for. Used by
// the organizer "preview before issue" flow.
async function previewEligible(hackathonId) {
  const event = await Hackathon.findById(hackathonId).lean();
  if (!event) return [];

  const out = [];

  // 1. Winners — read off event.winners (declared via declareWinners).
  const winners = Array.isArray(event.winners) ? event.winners : [];
  for (const w of winners) {
    const team = w.teamId ? await Team.findById(w.teamId).lean() : null;
    const members = team?.members ?? [];
    for (const m of members) {
      if (!m.userId) continue;
      const u = await User.findById(m.userId).lean();
      out.push({
        userId: m.userId,
        name: u?.name || m.user?.name,
        email: u?.email || m.user?.email,
        kind: 'WINNER',
        rank: w.rank,
        teamName: team?.name,
        projectTitle: w.projectTitle,
      });
    }
  }

  // 2. Participation — every approved registration with a finalized submission.
  const submissions = await Submission.find({ hackathonId, isDraft: false }).lean();
  const subTeams = new Set(submissions.map((s) => s.teamId).filter(Boolean));
  for (const teamId of subTeams) {
    const team = await Team.findById(teamId).lean();
    if (!team) continue;
    for (const m of team.members ?? []) {
      if (!m.userId) continue;
      // Skip if already in winners (winner certificate supersedes).
      if (out.some((o) => o.userId === m.userId && o.kind === 'WINNER')) continue;
      const u = await User.findById(m.userId).lean();
      out.push({
        userId: m.userId,
        name: u?.name || m.user?.name,
        email: u?.email || m.user?.email,
        kind: 'PARTICIPATION',
        teamName: team.name,
        projectTitle: submissions.find((s) => s.teamId === teamId)?.projectTitle,
      });
    }
  }

  // 3. Judges — assigned to this event.
  const judges = await Judge.find({ hackathonId }).lean();
  for (const j of judges) {
    if (!j.userId) continue;
    if (out.some((o) => o.userId === j.userId)) continue; // judges who were also participants get the participant cert
    const u = await User.findById(j.userId).lean();
    out.push({
      userId: j.userId,
      name: u?.name || j.user?.name,
      email: u?.email || j.user?.email,
      kind: 'JUDGE',
    });
  }

  return out;
}

// ── Issuance ──────────────────────────────────────────────────────
async function issueAll(hackathonId, { issuedById, dryRun = false } = {}) {
  const event = await Hackathon.findById(hackathonId).lean();
  if (!event) {
    const err = new Error('Event not found');
    err.status = 404;
    throw err;
  }
  const eff = lifecycle.effectiveStatus(event);
  if (!['COMPLETED', 'ARCHIVED'].includes(eff)) {
    const err = new Error(`Certificates can only be issued after results are finalized (event is ${eff}).`);
    err.status = 409;
    throw err;
  }
  if (!event.isResultsPublished) {
    const err = new Error('Publish results before issuing certificates.');
    err.status = 409;
    throw err;
  }

  const template = (await CertificateTemplate.findOne({ hackathonId }).lean()) ?? {};
  const eligible = await previewEligible(hackathonId);

  // Skip recipients who already have a certificate of this kind for this event.
  const existing = await IssuedCertificate.find({ hackathonId }).select('recipientUserId kind').lean();
  const existingKey = new Set(existing.map((c) => `${c.recipientUserId}::${c.kind}`));

  const toIssue = eligible.filter((e) => !existingKey.has(`${e.userId}::${e.kind}`));
  if (dryRun) return { eligible, toIssueCount: toIssue.length, alreadyIssued: existing.length };

  const created = [];
  for (const r of toIssue) {
    const vars = {
      recipientName: r.name || 'Participant',
      eventTitle: event.title,
      teamName: r.teamName || '',
      projectTitle: r.projectTitle || '',
      rank: r.rank ? ORDINAL(r.rank) : '',
    };
    const bodyTemplate =
      template.bodyByKind?.[r.kind] ||
      (r.kind === 'WINNER'
        ? 'awarded to {{recipientName}} for finishing {{rank}} place in {{eventTitle}} with project "{{projectTitle}}".'
        : r.kind === 'JUDGE'
          ? 'awarded to {{recipientName}} for serving as a judge in {{eventTitle}}.'
          : (template.bodyTemplate || 'awarded to {{recipientName}} for outstanding participation in {{eventTitle}}.'));

    const doc = await IssuedCertificate.create({
      _id: crypto.randomBytes(8).toString('hex'),
      hackathonId,
      hackathonTitle: event.title,
      organizationId: event.institutionId,
      recipientUserId: r.userId,
      recipientName: r.name,
      recipientEmail: r.email,
      kind: r.kind,
      rank: r.rank,
      projectTitle: r.projectTitle,
      teamName: r.teamName,
      bodyText: renderBody(bodyTemplate, vars),
      signatoryName: template.signatoryName,
      signatoryTitle: template.signatoryTitle,
      accentColor: template.accentColor || '#6366f1',
      verificationCode: makeCode(),
      issuedById,
    });
    created.push(doc.toJSON());
  }

  return { issuedCount: created.length, certificates: created };
}

// ── Reads ─────────────────────────────────────────────────────────
async function listForUser(userId) {
  const rows = await IssuedCertificate.find({ recipientUserId: userId, revoked: false })
    .sort({ issuedAt: -1 })
    .lean();
  return rows.map((r) => ({ ...r, id: r._id }));
}

async function listForEvent(hackathonId) {
  const rows = await IssuedCertificate.find({ hackathonId }).sort({ issuedAt: -1 }).lean();
  return rows.map((r) => ({ ...r, id: r._id }));
}

// Public verification — no auth. Returns a sanitized payload safe to share.
async function verifyByCode(code) {
  if (!code) return null;
  const r = await IssuedCertificate.findOne({ verificationCode: String(code).toUpperCase().trim() }).lean();
  if (!r || r.revoked) return null;
  return {
    code: r.verificationCode,
    issuedAt: r.issuedAt,
    recipientName: r.recipientName,
    kind: r.kind,
    rank: r.rank,
    hackathonTitle: r.hackathonTitle,
    teamName: r.teamName,
    projectTitle: r.projectTitle,
    bodyText: r.bodyText,
    signatoryName: r.signatoryName,
    signatoryTitle: r.signatoryTitle,
    accentColor: r.accentColor,
    verified: true,
  };
}

async function revoke(certificateId, reason) {
  await IssuedCertificate.findByIdAndUpdate(certificateId, { revoked: true, revokedReason: reason });
}

module.exports = {
  getTemplate, upsertTemplate, previewEligible, issueAll,
  listForUser, listForEvent, verifyByCode, revoke,
};
