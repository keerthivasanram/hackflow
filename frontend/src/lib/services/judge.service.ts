import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { mockScores, mockFeedbacks, mockJudges } from '@/lib/mock-data';
import { getSubmission, getAllSubmissions } from './submission.service';
import { getHackathon } from './hackathon.service';
import { useAuthStore } from '@/store/authStore';
import type { Submission, Score, Feedback, Judge, ScoreFormData } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';
const SCORES_KEY = 'scores';
const FEEDBACKS_KEY = 'feedbacks';

function currentJudgeId(): string {
  return useAuthStore.getState().user?.id ?? 'judge-1';
}
function loadScores(): Score[] { return loadMock<Score[]>(SCORES_KEY, mockScores); }
function saveScores(s: Score[]): void { saveMock(SCORES_KEY, s); }
function loadFeedbacks(): Feedback[] { return loadMock<Feedback[]>(FEEDBACKS_KEY, mockFeedbacks); }
function saveFeedbacks(f: Feedback[]): void { saveMock(FEEDBACKS_KEY, f); }

export interface JudgeProject {
  submission: Submission;
  isScored: boolean;
  score?: Score;
  feedback?: Feedback;
  hackathonId?: string;
}

export interface JudgeEvent {
  id: string;
  title: string;
  status?: string;
  effectiveStatus?: string;
  scoringOpen?: boolean;
}

export interface JudgeSubmissionDetail {
  submission: Submission;
  score?: Score;
  feedback?: Feedback;
  scoringOpen?: boolean;
  eventStatus?: string;
  ownOrgBias?: boolean;
}

/** Events the judge can review = events that have at least one finalized submission. */
export async function getJudgeEvents(): Promise<JudgeEvent[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const finalized = (await getAllSubmissions()).filter((s) => !s.isDraft);
    const ids = [...new Set(finalized.map((s) => s.hackathonId).filter(Boolean))] as string[];
    return Promise.all(ids.map(async (id) => ({ id, title: (await getHackathon(id)).title })));
  }
  return api.get<JudgeEvent[]>('/judge/events');
}

export async function getAssignedProjects(hackathonId?: string): Promise<JudgeProject[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const judgeId = currentJudgeId();
    const scores = loadScores();
    const feedbacks = loadFeedbacks();
    let subs = (await getAllSubmissions()).filter((s) => !s.isDraft);
    if (hackathonId) subs = subs.filter((s) => s.hackathonId === hackathonId);
    return subs.map((submission) => {
      const score = scores.find((sc) => sc.submissionId === submission.id && sc.judgeId === judgeId);
      const feedback = feedbacks.find((f) => f.submissionId === submission.id && f.judgeId === judgeId);
      return { submission, isScored: !!score, score, feedback, hackathonId: submission.hackathonId };
    });
  }
  const query = hackathonId ? `?hackathonId=${hackathonId}` : '';
  return api.get<JudgeProject[]>(`/judge/projects${query}`);
}

export async function getSubmissionForJudge(submissionId: string): Promise<JudgeSubmissionDetail> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const submission = await getSubmission(submissionId);
    const judgeId = currentJudgeId();
    const score = loadScores().find((s) => s.submissionId === submissionId && s.judgeId === judgeId);
    const feedback = loadFeedbacks().find((f) => f.submissionId === submissionId && f.judgeId === judgeId);
    return { submission, score, feedback, scoringOpen: true, ownOrgBias: false };
  }
  return api.get<JudgeSubmissionDetail>(`/judge/submissions/${submissionId}`);
}

/** Upsert this judge's score for a submission (one score per judge per submission). */
export async function submitScore(submissionId: string, data: ScoreFormData): Promise<Score> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const judgeId = currentJudgeId();
    const total = data.innovation + data.technicalComplexity + data.uiUx + data.scalability + data.presentation;
    const scores = loadScores();
    const idx = scores.findIndex((s) => s.submissionId === submissionId && s.judgeId === judgeId);
    const now = new Date().toISOString();
    let score: Score;
    if (idx !== -1) {
      score = { ...scores[idx], innovation: data.innovation, technicalComplexity: data.technicalComplexity, uiUx: data.uiUx, scalability: data.scalability, presentation: data.presentation, total, updatedAt: now };
      scores[idx] = score;
    } else {
      score = { id: `score-${Date.now()}`, judgeId, submissionId, innovation: data.innovation, technicalComplexity: data.technicalComplexity, uiUx: data.uiUx, scalability: data.scalability, presentation: data.presentation, total, createdAt: now, updatedAt: now };
      scores.push(score);
    }
    saveScores(scores);
    return score;
  }
  return api.post<Score>(`/judge/submissions/${submissionId}/score`, data);
}

export async function updateScore(submissionId: string, data: ScoreFormData): Promise<Score> {
  if (USE_MOCK) return submitScore(submissionId, data);
  return api.put<Score>(`/judge/submissions/${submissionId}/score`, data);
}

/** Upsert this judge's feedback for a submission. */
export async function submitFeedback(submissionId: string, text: string): Promise<Feedback> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const judgeId = currentJudgeId();
    const feedbacks = loadFeedbacks();
    const idx = feedbacks.findIndex((f) => f.submissionId === submissionId && f.judgeId === judgeId);
    const now = new Date().toISOString();
    let fb: Feedback;
    if (idx !== -1) {
      fb = { ...feedbacks[idx], text, createdAt: now };
      feedbacks[idx] = fb;
    } else {
      fb = { id: `fb-${Date.now()}`, judgeId, submissionId, text, createdAt: now };
      feedbacks.push(fb);
    }
    saveFeedbacks(feedbacks);
    return fb;
  }
  return api.post<Feedback>(`/judge/submissions/${submissionId}/feedback`, { text });
}

export async function getMyAssignments(): Promise<Judge[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return mockJudges;
  }
  return api.get<Judge[]>('/judge/assignments');
}

/** All persisted scores across judges — used by the leaderboard to aggregate rankings. */
export async function getAllScores(): Promise<Score[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 150));
    return loadScores();
  }
  return api.get<Score[]>('/scores');
}
