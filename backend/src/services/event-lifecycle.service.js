// Event lifecycle state machine — Phase 3.
//
// Status order:
//   DRAFT → PENDING_REVIEW → PUBLISHED → UPCOMING → ACTIVE → JUDGING → COMPLETED → ARCHIVED
//   (REJECTED is a terminal off-path state from PENDING_REVIEW.)
//
// `effectiveStatus(event, now)` is the authoritative state given current time
// and dates. The sweeper materializes it onto `event.status` periodically so
// reads that don't go through computeStatus still get reasonably-fresh data.

const { Hackathon, Submission, Challenge } = require('../models');

const ACTIVE_STATUSES = ['DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'UPCOMING', 'ACTIVE', 'JUDGING', 'COMPLETED'];
const READ_ONLY_STATUSES = ['ARCHIVED', 'REJECTED', 'COMPLETED'];

// Default judging window if not explicitly set: 7 days after submission close.
const DEFAULT_JUDGING_WINDOW_DAYS = 7;
// Default archive: 30 days after completedAt.
const DEFAULT_ARCHIVE_DELAY_DAYS = 30;

function plusDays(date, days) {
  return new Date(new Date(date).getTime() + days * 86400000);
}

// Pure function — derives the state an event SHOULD be in given dates + now.
// Doesn't mutate. Respects "stuck" states: DRAFT/PENDING_REVIEW/REJECTED don't
// auto-progress (they need an explicit publish/reject action).
function effectiveStatus(event, now = new Date()) {
  if (!event) return null;
  const cur = event.status;
  // Stuck states — never auto-progress.
  if (cur === 'DRAFT' || cur === 'PENDING_REVIEW' || cur === 'REJECTED') return cur;
  if (cur === 'ARCHIVED') return 'ARCHIVED';

  const startDate = event.startDate ? new Date(event.startDate) : null;
  const endDate = event.endDate ? new Date(event.endDate) : null;
  const subDeadline = event.submissionDeadline ? new Date(event.submissionDeadline) : endDate;
  const judgingDeadline = event.judgingDeadline
    ? new Date(event.judgingDeadline)
    : subDeadline
      ? plusDays(subDeadline, DEFAULT_JUDGING_WINDOW_DAYS)
      : null;
  const archiveDate = event.archiveDate
    ? new Date(event.archiveDate)
    : judgingDeadline
      ? plusDays(judgingDeadline, DEFAULT_ARCHIVE_DELAY_DAYS)
      : null;

  // Archive: only if results were published OR judgingDeadline has passed.
  if (archiveDate && now >= archiveDate && (event.isResultsPublished || (judgingDeadline && now >= judgingDeadline))) {
    return 'ARCHIVED';
  }
  if (judgingDeadline && now >= judgingDeadline) return 'COMPLETED';
  if (subDeadline && now >= subDeadline) return 'JUDGING';
  if (startDate && now >= startDate) return 'ACTIVE';
  if (cur === 'PUBLISHED' && startDate && now < startDate) return 'UPCOMING';
  // Default: leave it where it is.
  return cur;
}

// Transition an event in place — applies effective status and side effects.
// Returns the post-transition document (lean object).
async function transitionOne(event, now = new Date()) {
  const next = effectiveStatus(event, now);
  if (!next || next === event.status) return event;
  const before = event.status;

  const update = {
    status: next,
    $push: {
      lifecycleHistory: { from: before, to: next, at: now, reason: 'auto-sweeper' },
    },
  };

  // Side effects per target state
  if (next === 'JUDGING') {
    // Lock all submissions for this event so participants can't edit anymore.
    await Submission.updateMany({ hackathonId: event._id, isDraft: false }, { $set: { isLocked: true } });
  }
  if (next === 'COMPLETED' && !event.completedAt) {
    update.completedAt = now;
  }
  if (next === 'ARCHIVED' && !event.archivedAt) {
    update.archivedAt = now;
  }

  await Hackathon.updateOne({ _id: event._id }, update);
  return { ...event, ...update, status: next };
}

// Run a full sweep — call from a setInterval.
async function runSweeper(now = new Date()) {
  const candidates = await Hackathon.find({ status: { $in: ['PUBLISHED', 'UPCOMING', 'ACTIVE', 'JUDGING', 'COMPLETED'] } }).lean();
  let changed = 0;
  for (const ev of candidates) {
    const next = effectiveStatus(ev, now);
    if (next && next !== ev.status) {
      await transitionOne(ev, now);
      changed += 1;
    }
  }
  return { scanned: candidates.length, changed };
}

// Lazy decorator — call before returning event(s) to clients so the displayed
// status is always current even if the sweeper hasn't run yet.
function decorate(event, now = new Date()) {
  if (!event) return event;
  const eff = effectiveStatus(event, now);
  const isReadOnly = READ_ONLY_STATUSES.includes(eff);
  const submissionsOpen = eff === 'ACTIVE';
  const judgingOpen = eff === 'JUDGING';
  // Countdowns (ms) — null when irrelevant for the current phase.
  let countdownTo = null;
  let countdownLabel = null;
  if (eff === 'UPCOMING' && event.startDate) {
    countdownTo = new Date(event.startDate);
    countdownLabel = 'starts';
  } else if (eff === 'ACTIVE' && event.submissionDeadline) {
    countdownTo = new Date(event.submissionDeadline);
    countdownLabel = 'submissions close';
  } else if (eff === 'JUDGING' && event.judgingDeadline) {
    countdownTo = new Date(event.judgingDeadline);
    countdownLabel = 'judging closes';
  } else if (eff === 'JUDGING' && event.endDate) {
    countdownTo = plusDays(event.submissionDeadline || event.endDate, DEFAULT_JUDGING_WINDOW_DAYS);
    countdownLabel = 'judging closes';
  }
  return {
    ...event,
    effectiveStatus: eff,
    isReadOnly,
    submissionsOpen,
    judgingOpen,
    countdownTo,
    countdownLabel,
  };
}

function decorateMany(events, now = new Date()) {
  return events.map((e) => decorate(e, now));
}

module.exports = {
  effectiveStatus, transitionOne, runSweeper, decorate, decorateMany,
  ACTIVE_STATUSES, READ_ONLY_STATUSES, DEFAULT_JUDGING_WINDOW_DAYS, DEFAULT_ARCHIVE_DELAY_DAYS,
};
