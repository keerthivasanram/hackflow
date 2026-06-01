import { api } from '@/lib/api';
import { mockChallenges } from '@/lib/mock-data';
import type { Challenge, Hint, FlagSubmissionResult, Solve, ChallengeCategory, ChallengeDifficulty } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

export interface CreateChallengeInput {
  hackathonId: string;
  title: string;
  description: string;
  category: ChallengeCategory;
  difficulty: ChallengeDifficulty;
  basePoints: number;
  /** Plaintext flag — sent to the server, hashed there, never returned. */
  flag: string;
  attachmentUrl?: string;
  hints: { text: string; pointCost: number }[];
}

/**
 * Create a challenge. The flag goes to the server route which hashes it; the
 * plaintext flag is never stored client-side nor returned in the response.
 */
export async function createChallenge(input: CreateChallengeInput): Promise<Challenge> {
  const id = `ch-${Date.now()}`;
  // Server hashes + stores the flag; response excludes it.
  await fetch('/api/challenges', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      id,
      flag: input.flag,
      basePoints: input.basePoints,
      title: input.title,
      category: input.category,
      difficulty: input.difficulty,
    }),
  });
  // Return a client-safe Challenge object (no flag).
  return {
    id,
    hackathonId: input.hackathonId,
    title: input.title,
    description: input.description,
    category: input.category,
    difficulty: input.difficulty,
    basePoints: input.basePoints,
    currentPoints: input.basePoints,
    flagFormat: 'HACKFLOW{...}',
    attachmentUrls: input.attachmentUrl ? [input.attachmentUrl] : [],
    isReleased: false,
    authorId: 'me',
    hints: input.hints.map((h, i) => ({ id: `h-${i}`, challengeId: id, text: h.text, pointCost: h.pointCost, order: i + 1 })),
    solveCount: 0,
    solvedByMyTeam: false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function getChallenges(hackathonId: string): Promise<Challenge[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 350));
    return mockChallenges.filter((c) => c.hackathonId === hackathonId);
  }
  return api.get<Challenge[]>(`/hackathons/${hackathonId}/challenges`);
}

export async function getChallenge(challengeId: string): Promise<Challenge> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const c = mockChallenges.find((x) => x.id === challengeId);
    if (!c) throw new Error('Challenge not found');
    return {
      ...c,
      hints: [
        { id: 'h1', challengeId, text: 'Check the login form for SQL injection patterns.', pointCost: 10, order: 1, revealed: false },
        { id: 'h2', challengeId, text: 'Try classic OR 1=1-- payloads on the username field.', pointCost: 25, order: 2, revealed: false },
      ],
    };
  }
  return api.get<Challenge>(`/challenges/${challengeId}`);
}

export async function submitFlag(
  challengeId: string,
  flagAttempt: string,
  userId?: string,
): Promise<FlagSubmissionResult> {
  // Validation is ALWAYS server-side — even in mock mode it goes through the
  // Next.js Route Handler, which hashes & compares the flag server-side. The
  // client never validates flags or sees the flag/hash.
  const res = await fetch(`/api/challenges/${challengeId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ flag: flagAttempt, userId: userId ?? 'demo-user' }),
  });
  return (await res.json()) as FlagSubmissionResult;
}

export async function revealHint(hintId: string): Promise<Hint> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return { id: hintId, challengeId: '', text: 'Try a basic SQL injection like \" OR 1=1 --', pointCost: 10, order: 1, revealed: true };
  }
  return api.post<Hint>(`/hints/${hintId}/reveal`, {});
}

export async function getCtfLeaderboard(hackathonId: string): Promise<{ teamId: string; teamName: string; totalPoints: number; solveCount: number; lastSolveAt?: string }[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return [
      { teamId: 't1', teamName: 'Crypto Crusaders', totalPoints: 1850, solveCount: 6, lastSolveAt: '2025-09-21T14:23:00Z' },
      { teamId: 't2', teamName: 'Buffer Overlords', totalPoints: 1650, solveCount: 5, lastSolveAt: '2025-09-21T13:45:00Z' },
      { teamId: 't3', teamName: 'Hash Hunters', totalPoints: 1420, solveCount: 5, lastSolveAt: '2025-09-21T12:30:00Z' },
      { teamId: 't4', teamName: 'Stack Smashers', totalPoints: 1200, solveCount: 4, lastSolveAt: '2025-09-21T11:15:00Z' },
      { teamId: 't5', teamName: 'Packet Pirates', totalPoints: 980, solveCount: 4, lastSolveAt: '2025-09-21T10:50:00Z' },
    ];
  }
  return api.get(`/hackathons/${hackathonId}/ctf-leaderboard`);
}

export async function getRecentSolves(hackathonId: string): Promise<Solve[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return [];
  }
  return api.get<Solve[]>(`/hackathons/${hackathonId}/recent-solves`);
}
