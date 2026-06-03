// Question Bank — platform-curated central challenge library.
// Curation surface is platform-team only. Assignment endpoints are also used
// by org admins during event creation (but never enumerate the bank itself).

import { api } from '@/lib/api';

export interface QBDomain {
  id: string;
  key: string;
  name: string;
  description?: string;
  iconKey?: string;
  colorKey?: string;
  order: number;
  challengeCount: number;
}

export interface QBSubdomain {
  id: string;
  domainId: string;
  key: string;
  name: string;
  description?: string;
  order: number;
  challengeCount: number;
}

export type QBDifficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'INSANE';

export interface QBHint {
  id: string;
  order: number;
  text: string;
  pointCost: number;
}

export interface QBChallenge {
  id: string;
  domainId: string;
  subdomainId?: string;
  title: string;
  slug?: string;
  description?: string;
  category: string;
  difficulty: QBDifficulty;
  basePoints: number;
  flagFormat?: string;
  templateFlag?: string;
  attachmentUrls: string[];
  hints: QBHint[];
  tags: string[];
  authorId?: string;
  authorName?: string;
  isRetired: boolean;
  freshnessScore: number;     // 0-100, recovers over time
  usageCount: number;
  lastUsedAt?: string;
  reuseLockUntil?: string;
  usedByOrgIds: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface QBStats {
  domainCount: number;
  challengeCount: number;
  retiredCount: number;
  assignmentCount: number;
  averageFreshness: number;
}

export interface QBAssignment {
  id: string;
  bankChallengeId: string;
  hackathonId: string;
  organizationId?: string;
  assignedById?: string;
  assignedByName?: string;
  pointsOverride?: number;
  flagOverride?: string;
  bankChallengeTitle?: string;
  bankChallengeCategory?: string;
  bankChallengeDifficulty?: string;
  createdAt?: string;
}

// ── Stats ──────────────────────────────────────────────────────────
export const getBankStats = () => api.get<QBStats>('/question-bank/stats');

// ── Domains ────────────────────────────────────────────────────────
export const listDomains = () => api.get<QBDomain[]>('/question-bank/domains');
export const createDomain = (input: Partial<QBDomain>) =>
  api.post<QBDomain>('/question-bank/domains', input);
export const updateDomain = (id: string, input: Partial<QBDomain>) =>
  api.patch<QBDomain>(`/question-bank/domains/${id}`, input);
export const deleteDomain = (id: string) =>
  api.delete<{ ok: true }>(`/question-bank/domains/${id}`);

// ── Subdomains ─────────────────────────────────────────────────────
export const listSubdomains = (domainId?: string) =>
  api.get<QBSubdomain[]>(`/question-bank/subdomains${domainId ? `?domainId=${encodeURIComponent(domainId)}` : ''}`);
export const createSubdomain = (input: Partial<QBSubdomain> & { domainId: string; name: string }) =>
  api.post<QBSubdomain>('/question-bank/subdomains', input);
export const updateSubdomain = (id: string, input: Partial<QBSubdomain>) =>
  api.patch<QBSubdomain>(`/question-bank/subdomains/${id}`, input);
export const deleteSubdomain = (id: string) =>
  api.delete<{ ok: true }>(`/question-bank/subdomains/${id}`);

// ── Challenges ─────────────────────────────────────────────────────
export interface ListChallengesQuery {
  domainId?: string;
  subdomainId?: string;
  difficulty?: QBDifficulty;
  q?: string;
  includeRetired?: boolean;
}

export function listBankChallenges(query: ListChallengesQuery = {}) {
  const params = new URLSearchParams();
  if (query.domainId) params.set('domainId', query.domainId);
  if (query.subdomainId) params.set('subdomainId', query.subdomainId);
  if (query.difficulty) params.set('difficulty', query.difficulty);
  if (query.q) params.set('q', query.q);
  if (query.includeRetired) params.set('includeRetired', 'true');
  const qs = params.toString();
  return api.get<QBChallenge[]>(`/question-bank/challenges${qs ? `?${qs}` : ''}`);
}

export const getBankChallenge = (id: string) =>
  api.get<QBChallenge>(`/question-bank/challenges/${id}`);

export const createBankChallenge = (input: Partial<QBChallenge>) =>
  api.post<QBChallenge>('/question-bank/challenges', input);

export const updateBankChallenge = (id: string, input: Partial<QBChallenge>) =>
  api.patch<QBChallenge>(`/question-bank/challenges/${id}`, input);

export const deleteBankChallenge = (id: string) =>
  api.delete<{ ok: true }>(`/question-bank/challenges/${id}`);

// ── Rotation engine / assignment ───────────────────────────────────
export interface SuggestQuery {
  organizationId?: string;
  domainId?: string;
  difficulty?: QBDifficulty;
  count?: number;
  exclude?: string[];
}

export function suggestChallenges(q: SuggestQuery = {}) {
  const params = new URLSearchParams();
  if (q.organizationId) params.set('organizationId', q.organizationId);
  if (q.domainId) params.set('domainId', q.domainId);
  if (q.difficulty) params.set('difficulty', q.difficulty);
  if (q.count) params.set('count', String(q.count));
  if (q.exclude?.length) params.set('exclude', q.exclude.join(','));
  const qs = params.toString();
  return api.get<QBChallenge[]>(`/question-bank/suggest${qs ? `?${qs}` : ''}`);
}

export interface AssignInput {
  bankChallengeId: string;
  hackathonId: string;
  organizationId?: string;
  pointsOverride?: number;
  flagOverride?: string;
}

export const assignBankChallenge = (input: AssignInput) =>
  api.post<{ assignmentId: string; challengeId: string; flagAssigned: string; points: number }>(
    '/question-bank/assign',
    input,
  );

export const listAssignments = (hackathonId?: string, organizationId?: string) => {
  const params = new URLSearchParams();
  if (hackathonId) params.set('hackathonId', hackathonId);
  if (organizationId) params.set('organizationId', organizationId);
  const qs = params.toString();
  return api.get<QBAssignment[]>(`/question-bank/assignments${qs ? `?${qs}` : ''}`);
};

export const unassignBankChallenge = (assignmentId: string) =>
  api.delete<{ ok: true }>(`/question-bank/assignments/${assignmentId}`);
