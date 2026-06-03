/**
 * Push hack-1 forward so it's ACTIVE again, then assign a handful of bank
 * challenges to it via the real assignment pipeline (which writes flagHash +
 * generates per-event rotated flags). Prints the flags so they can be tested.
 *
 *   node src/utils/bootstrap-active-event.js
 */
require('dotenv').config();
const { connectDB, mongoose } = require('../config/db');
const { Hackathon, Challenge, BankChallenge, Solve, FlagAttempt, ChallengeAssignment } = require('../models');
const qb = require('../services/question-bank.service');

const TARGET_EVENT = 'hack-1';
const CHALLENGES_TO_ASSIGN = 5;

async function run() {
  await connectDB();

  // 1. Move hack-1 back into ACTIVE territory.
  const now = new Date();
  const startDate = new Date(now.getTime() - 86400000);                // yesterday
  const endDate = new Date(now.getTime() + 14 * 86400000);             // +14 days
  const submissionDeadline = new Date(now.getTime() + 14 * 86400000);
  const judgingDeadline = new Date(now.getTime() + 21 * 86400000);
  const archiveDate = new Date(now.getTime() + 60 * 86400000);

  await Hackathon.updateOne(
    { _id: TARGET_EVENT },
    {
      $set: {
        status: 'ACTIVE',
        startDate, endDate, submissionDeadline,
        judgingDeadline, archiveDate,
        archivedAt: null,
        completedAt: null,
      },
    },
  );
  console.log(`✓ ${TARGET_EVENT} → ACTIVE (ends ${endDate.toISOString().slice(0, 10)})`);

  // 2. Wipe any prior assignments + challenges + solves for this event so the
  //    test data starts clean.
  await Promise.all([
    Challenge.deleteMany({ hackathonId: TARGET_EVENT }),
    ChallengeAssignment.deleteMany({ hackathonId: TARGET_EVENT }),
    Solve.deleteMany({ hackathonId: TARGET_EVENT }),
    FlagAttempt.deleteMany({ hackathonId: TARGET_EVENT }),
  ]);
  console.log('✓ Cleared prior challenges/assignments/solves for this event');

  // 3. Pick the freshest N bank challenges and assign them.
  const candidates = await BankChallenge.find({ isRetired: { $ne: true } })
    .sort({ freshnessScore: -1 })
    .limit(CHALLENGES_TO_ASSIGN)
    .lean();

  if (candidates.length === 0) {
    console.error('✗ No bank challenges found. Run: npm run seed:bank');
    process.exit(1);
  }

  console.log(`\nAssigning ${candidates.length} bank challenges to ${TARGET_EVENT}…\n`);
  const flagsToTest = [];
  for (const bank of candidates) {
    const result = await qb.assignToEvent({
      bankChallengeId: bank._id,
      hackathonId: TARGET_EVENT,
      organizationId: 'inst-default',
      assignedById: 'user-hod',
      assignedByName: 'Dr. Nita Rao',
    });
    // Mark released so participants can actually see + submit.
    await Challenge.updateOne({ _id: result.challengeId }, { $set: { isReleased: true } });
    flagsToTest.push({
      title: bank.title,
      difficulty: bank.difficulty,
      points: result.points,
      flag: result.flagAssigned,
    });
  }

  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  TEST FLAGS — copy any of these and submit on /hackathon/hack-1/');
  console.log('  challenges as alex@hackflow.com / password123');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  for (const f of flagsToTest) {
    console.log(`  [${f.difficulty.padEnd(6)} · ${String(f.points).padStart(3)} pts] ${f.title}`);
    console.log(`            → ${f.flag}`);
  }
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\n✓ Bootstrap complete. Sign in and try submitting one.\n');

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('Bootstrap failed:', err);
  process.exit(1);
});
