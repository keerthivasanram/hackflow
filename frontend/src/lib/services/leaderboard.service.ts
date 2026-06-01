import { api } from '@/lib/api';
import { getSubmissionsByHackathon } from './submission.service';
import { getAllScores } from './judge.service';
import { getHackathon } from './hackathon.service';
import type { LeaderboardEntry } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

// Demo fallback for public events that have no real submissions/scores yet.
function mockEntries(): LeaderboardEntry[] {
  return [
    { rank: 1, totalScore: 43.6, judgeCount: 3, submission: { id: 'sub-1', projectTitle: 'EcoScan AI', techStack: ['React', 'Python', 'TensorFlow'], team: { id: 't1', name: 'Neural Ninjas' } }, scores: [{ id: 's1', judgeId: 'j1', submissionId: 'sub-1', innovation: 9, technicalComplexity: 9, uiUx: 8, scalability: 9, presentation: 9, total: 44, createdAt: '', updatedAt: '' }] },
    { rank: 2, totalScore: 39.2, judgeCount: 3, submission: { id: 'sub-2', projectTitle: 'ClimateTrack Pro', techStack: ['Next.js', 'FastAPI'], team: { id: 't2', name: 'Code Storm' } }, scores: [{ id: 's2', judgeId: 'j1', submissionId: 'sub-2', innovation: 8, technicalComplexity: 8, uiUx: 7, scalability: 8, presentation: 8, total: 39, createdAt: '', updatedAt: '' }] },
    { rank: 3, totalScore: 36.8, judgeCount: 3, submission: { id: 'sub-3', projectTitle: 'HealthBridge', techStack: ['Vue', 'Node.js', 'MongoDB'], team: { id: 't3', name: 'The Hackers' } }, scores: [{ id: 's3', judgeId: 'j1', submissionId: 'sub-3', innovation: 7, technicalComplexity: 8, uiUx: 7, scalability: 7, presentation: 8, total: 37, createdAt: '', updatedAt: '' }] },
    { rank: 4, totalScore: 32.0, judgeCount: 2, submission: { id: 'sub-4', projectTitle: 'DevCollab', techStack: ['React', 'Go'], team: { id: 't4', name: 'Byte Busters' } } },
    { rank: 5, totalScore: 28.4, judgeCount: 2, submission: { id: 'sub-5', projectTitle: 'SmartFarm', techStack: ['Angular', 'Django'], team: { id: 't5', name: 'Ctrl+Alt+Elite' } } },
  ];
}

/** Computed leaderboard: aggregate each finalized submission's average score across judges. */
export async function getLeaderboard(hackathonId: string): Promise<LeaderboardEntry[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const subs = (await getSubmissionsByHackathon(hackathonId)).filter((s) => !s.isDraft);
    const allScores = await getAllScores();

    const ranked = subs
      .map((submission) => {
        const subScores = allScores.filter((sc) => sc.submissionId === submission.id);
        const judgeCount = subScores.length;
        const avg = judgeCount ? subScores.reduce((a, s) => a + s.total, 0) / judgeCount : 0;
        return {
          totalScore: Math.round(avg * 10) / 10,
          judgeCount,
          scores: subScores,
          submission: {
            id: submission.id,
            projectTitle: submission.projectTitle,
            techStack: submission.techStack,
            githubLink: submission.githubLink,
            team: submission.team,
          },
        };
      })
      .filter((e) => e.judgeCount > 0)
      .sort((a, b) => b.totalScore - a.totalScore);

    // No real scores for this event yet → show the demo leaderboard.
    if (ranked.length === 0) return mockEntries();

    return ranked.map((e, i): LeaderboardEntry => ({ rank: i + 1, ...e }));
  }
  return api.get<LeaderboardEntry[]>(`/leaderboard/${hackathonId}`);
}

export async function getWinners(hackathonId: string, limit = 3): Promise<LeaderboardEntry[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const h = await getHackathon(hackathonId);
    // Prefer organizer-declared winners; else top-N of the computed leaderboard.
    if (h.winners?.length) {
      return h.winners.slice(0, limit).map((w): LeaderboardEntry => ({
        rank: w.rank,
        totalScore: 0,
        judgeCount: 0,
        submission: { id: w.submissionId, projectTitle: w.projectTitle, techStack: [], team: { id: w.teamId, name: w.teamName } },
      }));
    }
    return (await getLeaderboard(hackathonId)).slice(0, limit);
  }
  return api.get<LeaderboardEntry[]>(`/leaderboard/${hackathonId}/winners?limit=${limit}`);
}
