import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { patchHackathon, applyHackathonPatch, getAllMockOrgEvents } from './hackathon.service';
import { getSubmissionsByHackathon, setSubmissionLock } from './submission.service';
import { mockUsers, mockHackathons, mockJudges, mockAdminTeams, mockSubmissions, mockScores } from '@/lib/mock-data';
import type { User, Hackathon, HackathonStatus, Judge, Role, PaginatedResponse, Submission, Team, RegistrationStatus, Score } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

export interface AdminStats {
  totalUsers: number;
  participantCount: number;
  organizerCount: number;
  judgeCount: number;
  adminCount: number;
  totalHackathons: number;
  activeHackathons: number;
  totalSubmissions: number;
  totalJudgeAssignments: number;
  activeJudges: number;
  recentActivity: { id: string; type: string; description: string; createdAt: string }[];
}

export async function getAdminStats(): Promise<AdminStats> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return {
      totalUsers: 1247, participantCount: 1100, organizerCount: 120, judgeCount: 25, adminCount: 2,
      totalHackathons: 48, activeHackathons: 3, totalSubmissions: 312, totalJudgeAssignments: 89,
      activeJudges: 12,
      recentActivity: [
        { id: '1', type: 'USER_JOINED', description: 'Alex Chen joined as Participant', createdAt: new Date(Date.now() - 5 * 60000).toISOString() },
        { id: '2', type: 'SUBMISSION_FILED', description: 'Team "Neural Ninjas" submitted EcoScan AI', createdAt: new Date(Date.now() - 22 * 60000).toISOString() },
        { id: '3', type: 'HACKATHON_CREATED', description: 'New hackathon "ClimateHack 2025" created', createdAt: new Date(Date.now() - 60 * 60000).toISOString() },
        { id: '4', type: 'JUDGE_ASSIGNED', description: 'Dr. Sarah Kim assigned to AI Innovation Challenge', createdAt: new Date(Date.now() - 3 * 3600000).toISOString() },
      ],
    };
  }
  return api.get<AdminStats>('/admin/stats');
}

export async function getUsers(params?: { role?: Role | string; search?: string; page?: number; limit?: number }): Promise<PaginatedResponse<User>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const filtered = params?.search
      ? mockUsers.filter((u) => u.name.toLowerCase().includes(params.search!.toLowerCase()) || u.email.toLowerCase().includes(params.search!.toLowerCase()))
      : mockUsers;
    const roleFiltered = params?.role && params.role !== 'ALL' ? filtered.filter((u) => u.role === params.role) : filtered;
    return { data: roleFiltered, total: roleFiltered.length, page: 1, pageSize: 20, hasMore: false };
  }
  const query = new URLSearchParams(params as Record<string, string>).toString();
  return api.get<PaginatedResponse<User>>(`/admin/users?${query}`);
}

export async function changeUserRole(userId: string, role: Role): Promise<User> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const user = mockUsers.find((u) => u.id === userId) ?? mockUsers[0];
    return { ...user, role };
  }
  return api.patch<User>(`/admin/users/${userId}/role`, { role });
}

export async function deleteUser(userId: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return;
  }
  await api.delete(`/admin/users/${userId}`);
}

export async function getAllHackathons(params?: { status?: string; search?: string; page?: number }): Promise<PaginatedResponse<Hackathon>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    // Global mock events + org-created events, all with persisted patches applied.
    const orgEvents = getAllMockOrgEvents();
    const orgIds = new Set(orgEvents.map((h) => h.id));
    const all = [...orgEvents, ...mockHackathons.filter((h) => !orgIds.has(h.id)).map(applyHackathonPatch)];
    let filtered = params?.search
      ? all.filter((h) => h.title.toLowerCase().includes(params.search!.toLowerCase()))
      : all;
    if (params?.status && params.status !== 'ALL') filtered = filtered.filter((h) => h.status === params.status);
    return { data: filtered, total: filtered.length, page: 1, pageSize: 20, hasMore: false };
  }
  const query = new URLSearchParams(params as Record<string, string>).toString();
  return api.get<PaginatedResponse<Hackathon>>(`/admin/hackathons?${query}`);
}

export async function setHackathonStatus(id: string, status: HackathonStatus): Promise<Hackathon> {
  if (USE_MOCK) {
    // Persisted via the hackathon patch store (survives reloads, works for any event).
    return patchHackathon(id, { status });
  }
  return api.patch<Hackathon>(`/admin/hackathons/${id}/status`, { status });
}

export async function getSubmissionsAdmin(hackathonId: string): Promise<Submission[]> {
  if (USE_MOCK) {
    return getSubmissionsByHackathon(hackathonId);
  }
  return api.get<Submission[]>(`/admin/hackathons/${hackathonId}/submissions`);
}

export async function lockSubmission(submissionId: string): Promise<void> {
  if (USE_MOCK) {
    await setSubmissionLock(submissionId, true);
    return;
  }
  await api.post(`/admin/submissions/${submissionId}/lock`, {});
}

export async function unlockSubmission(submissionId: string): Promise<void> {
  if (USE_MOCK) {
    await setSubmissionLock(submissionId, false);
    return;
  }
  await api.post(`/admin/submissions/${submissionId}/unlock`, {});
}

// ─── Judge assignments (persisted) ────────────────────────────────
const JUDGE_ASSIGN_KEY = 'judge_assignments';
function loadAssignments(): Record<string, Judge[]> {
  return loadMock<Record<string, Judge[]>>(JUDGE_ASSIGN_KEY, {});
}
function saveAssignments(data: Record<string, Judge[]>): void {
  saveMock(JUDGE_ASSIGN_KEY, data);
}
/** Seed an event's judge list from mock once, then read from the store. */
function seedAssignments(hackathonId: string): Judge[] {
  const all = loadAssignments();
  if (!all[hackathonId]) {
    all[hackathonId] = mockJudges.filter((j) => j.hackathonId === hackathonId);
    saveAssignments(all);
  }
  return all[hackathonId];
}

export async function assignJudge(hackathonId: string, email: string): Promise<Judge> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const user = mockUsers.find((u) => u.email === email) ?? { ...mockUsers[0], email };
    const judge: Judge = {
      id: `judge-${Date.now()}`, userId: user.id, hackathonId, assignedAt: new Date().toISOString(),
      user: { id: user.id, name: user.name, email: user.email, avatarUrl: user.avatarUrl },
    };
    const all = loadAssignments();
    all[hackathonId] = [...seedAssignments(hackathonId), judge];
    saveAssignments(all);
    return judge;
  }
  return api.post<Judge>(`/admin/hackathons/${hackathonId}/judges`, { email });
}

export async function removeJudge(judgeId: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const all = loadAssignments();
    for (const hid of Object.keys(all)) {
      all[hid] = all[hid].filter((j) => j.id !== judgeId);
    }
    saveAssignments(all);
    return;
  }
  await api.delete(`/admin/judges/${judgeId}`);
}

export async function getHackathonJudges(hackathonId: string): Promise<Judge[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return seedAssignments(hackathonId);
  }
  return api.get<Judge[]>(`/admin/hackathons/${hackathonId}/judges`);
}

// ─── Team management ──────────────────────────────────────────────

export type AdminTeam = Team & { registrationStatus: RegistrationStatus };
export type AdminTeamDetail = AdminTeam & { submission?: Submission; scores: Score[] };

export async function getAdminTeams(hackathonId?: string): Promise<AdminTeam[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const teams = mockAdminTeams as AdminTeam[];
    return hackathonId ? teams.filter((t) => t.hackathonId === hackathonId) : teams;
  }
  const q = hackathonId ? `?hackathonId=${hackathonId}` : '';
  return api.get<AdminTeam[]>(`/admin/teams${q}`);
}

export async function getAdminTeamDetail(teamId: string): Promise<AdminTeamDetail> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const team = (mockAdminTeams as AdminTeam[]).find((t) => t.id === teamId) ?? (mockAdminTeams[0] as AdminTeam);
    const submission = team.submissionId ? mockSubmissions.find((s) => s.id === team.submissionId) : undefined;
    const scores = teamId === 'team-1' ? mockScores : [];
    return { ...team, submission, scores };
  }
  return api.get<AdminTeamDetail>(`/admin/teams/${teamId}`);
}
