import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { mockUsers } from '@/lib/mock-data';
import { useAuthStore } from '@/store/authStore';
import type { Registration, RegistrationStatus, User } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';
const KEY = 'registrations';

function loadAll(): Record<string, Registration[]> {
  return loadMock<Record<string, Registration[]>>(KEY, {});
}
function saveAll(data: Record<string, Registration[]>): void {
  saveMock(KEY, data);
}
/** Seed an event's roster from mock once, then read/mutate the persisted copy. */
function seed(hackathonId: string): Registration[] {
  const all = loadAll();
  if (!all[hackathonId]) {
    all[hackathonId] = genMockRegistrations(hackathonId);
    saveAll(all);
  }
  return all[hackathonId];
}

function genMockRegistrations(hackathonId: string): Registration[] {
  const statuses: RegistrationStatus[] = ['APPROVED', 'APPROVED', 'APPROVED', 'PENDING', 'PENDING', 'WAITLISTED', 'WITHDRAWN', 'REJECTED'];
  return mockUsers.slice(0, 8).map((u, i) => ({
    id: `reg-${u.id}-${hackathonId}`,
    hackathonId,
    userId: u.id,
    teamId: i < 4 ? `team-${i + 1}` : undefined,
    status: statuses[i] ?? 'PENDING',
    registeredAt: new Date(Date.now() - (8 - i) * 86400000).toISOString(),
    approvedAt: statuses[i] === 'APPROVED' ? new Date(Date.now() - (7 - i) * 86400000).toISOString() : undefined,
    formData: { tshirt: 'M', dietary: 'None', experience: i % 2 === 0 ? 'Intermediate' : 'Beginner' },
    user: {
      id: u.id,
      name: u.name,
      email: u.email,
      avatarUrl: u.avatarUrl,
      college: u.college,
      company: u.company,
    } as Pick<User, 'id' | 'name' | 'email' | 'avatarUrl' | 'college' | 'company'>,
    team: i < 4 ? { id: `team-${i + 1}`, name: `Team ${i + 1}` } : undefined,
  }));
}

export async function getRegistrations(hackathonId: string, status?: RegistrationStatus): Promise<Registration[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    let regs = seed(hackathonId);
    if (status) regs = regs.filter((r) => r.status === status);
    return regs;
  }
  const q = status ? `?status=${status}` : '';
  return api.get<Registration[]>(`/hackathons/${hackathonId}/registrations${q}`);
}

export async function approveRegistrations(ids: string[]): Promise<{ approved: number }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const all = loadAll();
    const set = new Set(ids);
    const now = new Date().toISOString();
    for (const hid of Object.keys(all)) {
      all[hid] = all[hid].map((r) => (set.has(r.id) ? { ...r, status: 'APPROVED' as RegistrationStatus, approvedAt: now } : r));
    }
    saveAll(all);
    return { approved: ids.length };
  }
  return api.post<{ approved: number }>('/registrations/bulk-approve', { ids });
}

export async function rejectRegistrations(ids: string[], reason: string): Promise<{ rejected: number }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const all = loadAll();
    const set = new Set(ids);
    for (const hid of Object.keys(all)) {
      all[hid] = all[hid].map((r) => (set.has(r.id) ? { ...r, status: 'REJECTED' as RegistrationStatus, rejectionReason: reason } : r));
    }
    saveAll(all);
    return { rejected: ids.length };
  }
  return api.post<{ rejected: number }>('/registrations/bulk-reject', { ids, reason });
}

export async function promoteFromWaitlist(hackathonId: string, count = 10): Promise<{ promoted: number }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const all = loadAll();
    const regs = all[hackathonId] ?? seed(hackathonId);
    const now = new Date().toISOString();
    let promoted = 0;
    all[hackathonId] = regs.map((r) => {
      if (r.status === 'WAITLISTED' && promoted < count) {
        promoted += 1;
        return { ...r, status: 'APPROVED' as RegistrationStatus, approvedAt: now };
      }
      return r;
    });
    saveAll(all);
    return { promoted };
  }
  return api.post<{ promoted: number }>(`/hackathons/${hackathonId}/promote-waitlist`, { count });
}

export async function register(hackathonId: string, formData?: Record<string, string | number | boolean>): Promise<Registration> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const u = useAuthStore.getState().user;
    const reg: Registration = {
      id: `reg-${u?.id ?? 'me'}-${hackathonId}`,
      hackathonId,
      userId: u?.id ?? 'current-user',
      status: 'PENDING',
      registeredAt: new Date().toISOString(),
      formData,
      user: u ? { id: u.id, name: u.name, email: u.email, avatarUrl: u.avatarUrl, college: u.college, company: u.company } : undefined,
    };
    const all = loadAll();
    const existing = all[hackathonId] ?? seed(hackathonId);
    // Replace any prior registration by the same user; otherwise prepend.
    all[hackathonId] = [reg, ...existing.filter((r) => r.id !== reg.id)];
    saveAll(all);
    return reg;
  }
  return api.post<Registration>(`/hackathons/${hackathonId}/register`, { formData });
}

export function exportToCsv(registrations: Registration[]): string {
  const headers = ['Name', 'Email', 'Team', 'Status', 'Registered At', 'College', 'Company'];
  const rows = registrations.map((r) => [
    r.user?.name ?? '',
    r.user?.email ?? '',
    r.team?.name ?? '',
    r.status,
    new Date(r.registeredAt).toLocaleString(),
    r.user?.college ?? '',
    r.user?.company ?? '',
  ]);
  return [headers, ...rows].map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}
