import 'server-only';
import { createHash } from 'crypto';

/**
 * SERVER-ONLY CTF data store.
 *
 * The `server-only` import guarantees this module can NEVER be bundled into a
 * client component — flag hashes and validation logic never reach the browser.
 * In mock mode this is an in-memory store seeded with hashed flags; the real
 * backend later swaps the data source with the same function signatures.
 *
 * Security rules honored:
 *  - Flags are stored ONLY as SHA-256 hashes (never plaintext).
 *  - Validation happens here, server-side; the client only ever sees a boolean
 *    result + awarded points.
 */

export function hashFlag(flag: string): string {
  // Normalize trivial whitespace; keep case-sensitive (flags are exact).
  return createHash('sha256').update(flag.trim()).digest('hex');
}

interface ChallengeRecord {
  id: string;
  flagHash: string;
  basePoints: number;
  hints: { id: string; penalty: number }[];
}

// Seeded demo challenges for hack-4 (CyberSec CTF). Hashes computed from the
// plaintext flags shown in comments — the plaintext is NOT shipped anywhere.
const SEED: ChallengeRecord[] = [
  { id: 'ch-1', basePoints: 100, hints: [{ id: 'h1', penalty: 10 }, { id: 'h2', penalty: 25 }], flagHash: hashFlag('HACKFLOW{sql_injection_101}') },
  { id: 'ch-2', basePoints: 200, hints: [{ id: 'h1', penalty: 20 }], flagHash: hashFlag('HACKFLOW{rsa_small_e_attack}') },
  { id: 'ch-3', basePoints: 400, hints: [], flagHash: hashFlag('HACKFLOW{reverse_the_binary}') },
  { id: 'ch-4', basePoints: 250, hints: [{ id: 'h1', penalty: 25 }], flagHash: hashFlag('HACKFLOW{volatility_is_fun}') },
  { id: 'ch-5', basePoints: 500, hints: [], flagHash: hashFlag('HACKFLOW{stack_smashed_it}') },
];

const challenges = new Map<string, ChallengeRecord>(SEED.map((c) => [c.id, c]));

// In-memory solve + attempt tracking (per process; resets on restart in mock).
const solves = new Map<string, Set<string>>();        // challengeId → set of userIds
const firstBloodTaken = new Set<string>();             // challengeId
const attemptLog = new Map<string, number[]>();        // `${userId}:${challengeId}` → timestamps

const RATE_LIMIT = 5;          // attempts
const RATE_WINDOW_MS = 60_000; // per minute

export interface ValidateResult {
  isCorrect: boolean;
  pointsAwarded?: number;
  isFirstBlood?: boolean;
  message: string;
  rateLimited?: boolean;
}

export function getChallengeRecord(id: string): ChallengeRecord | undefined {
  return challenges.get(id);
}

/** Upsert a challenge's flag hash (used by the admin create/update route). */
export function setChallengeFlag(id: string, plaintextFlag: string, basePoints: number) {
  const existing = challenges.get(id);
  challenges.set(id, {
    id,
    flagHash: hashFlag(plaintextFlag),
    basePoints,
    hints: existing?.hints ?? [],
  });
}

function checkRateLimit(userId: string, challengeId: string): boolean {
  const key = `${userId}:${challengeId}`;
  const now = Date.now();
  const recent = (attemptLog.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  recent.push(now);
  attemptLog.set(key, recent);
  return recent.length <= RATE_LIMIT;
}

/**
 * Validate a flag submission entirely server-side.
 * Never returns the flag or its hash.
 */
export function validateFlag(challengeId: string, userId: string, flagAttempt: string): ValidateResult {
  if (!checkRateLimit(userId, challengeId)) {
    return { isCorrect: false, rateLimited: true, message: 'Too many attempts. Wait a minute and try again.' };
  }

  const rec = challenges.get(challengeId);
  if (!rec) return { isCorrect: false, message: 'Challenge not found.' };

  const solvedSet = solves.get(challengeId) ?? new Set<string>();
  if (solvedSet.has(userId)) {
    return { isCorrect: true, pointsAwarded: 0, message: 'You already solved this challenge.' };
  }

  const correct = hashFlag(flagAttempt) === rec.flagHash;
  if (!correct) {
    return { isCorrect: false, message: 'Incorrect flag. Keep trying!' };
  }

  // Award points (with first-blood bonus).
  const isFirstBlood = !firstBloodTaken.has(challengeId);
  if (isFirstBlood) firstBloodTaken.add(challengeId);
  const points = isFirstBlood ? Math.floor(rec.basePoints * 1.1) : rec.basePoints;

  solvedSet.add(userId);
  solves.set(challengeId, solvedSet);

  return {
    isCorrect: true,
    pointsAwarded: points,
    isFirstBlood,
    message: isFirstBlood ? '🩸 FIRST BLOOD! +10% bonus' : 'Correct! Points awarded.',
  };
}
