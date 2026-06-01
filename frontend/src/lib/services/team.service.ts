import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { mockTeam } from '@/lib/mock-data';
import type { Team, TeamInvite } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';
const KEY = 'teams';

function loadAll(): Record<string, Team> {
  return loadMock<Record<string, Team>>(KEY, { [mockTeam.id]: mockTeam });
}
function saveAll(data: Record<string, Team>): void {
  saveMock(KEY, data);
}

export async function getMyTeam(hackathonId?: string): Promise<Team | null> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const teams = Object.values(loadAll());
    const scoped = hackathonId ? teams.filter((t) => t.hackathonId === hackathonId) : teams;
    // Newest team for this event (createTeam → getMyTeam chains correctly).
    return scoped.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0] ?? null;
  }
  const query = hackathonId ? `?hackathonId=${hackathonId}` : '';
  return api.get<Team | null>(`/teams/my${query}`);
}

export async function getTeam(id: string): Promise<Team> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return loadAll()[id] ?? mockTeam;
  }
  return api.get<Team>(`/teams/${id}`);
}

export async function createTeam(hackathonId: string, name: string): Promise<Team> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const now = new Date().toISOString();
    const team: Team = { ...mockTeam, id: `team-${Date.now()}`, name, hackathonId, submissionId: undefined, createdAt: now, updatedAt: now };
    const all = loadAll();
    all[team.id] = team;
    saveAll(all);
    return team;
  }
  return api.post<Team>('/teams', { hackathonId, name });
}

/** Persist the link from a team to its submission (survives reload). */
export async function setTeamSubmission(teamId: string, submissionId: string): Promise<Team> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 150));
    const all = loadAll();
    const existing = all[teamId] ?? mockTeam;
    all[teamId] = { ...existing, id: teamId, submissionId, updatedAt: new Date().toISOString() };
    saveAll(all);
    return all[teamId];
  }
  return api.patch<Team>(`/teams/${teamId}`, { submissionId });
}

export async function inviteMember(teamId: string, email: string): Promise<TeamInvite> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    return { id: 'inv-new', teamId, senderId: 'user-1', receiverId: 'user-x', receiver: { id: 'user-x', name: 'New User', email }, status: 'PENDING', token: 'tok_new', expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(), createdAt: new Date().toISOString() };
  }
  return api.post<TeamInvite>(`/teams/${teamId}/invite`, { email });
}

export async function acceptInvite(token: string): Promise<Team> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    return mockTeam;
  }
  return api.post<Team>('/teams/accept-invite', { token });
}

export async function declineInvite(inviteId: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return;
  }
  await api.post(`/teams/decline-invite/${inviteId}`, {});
}

export async function revokeInvite(inviteId: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return;
  }
  await api.delete(`/teams/invite/${inviteId}`);
}

export async function leaveTeam(teamId: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return;
  }
  await api.post(`/teams/${teamId}/leave`, {});
}

export async function removeMember(teamId: string, userId: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return;
  }
  await api.delete(`/teams/${teamId}/members/${userId}`);
}
