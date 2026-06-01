import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { mockHackathons, mockAnnouncements } from '@/lib/mock-data';
import type { Hackathon, Announcement, HackathonFormData, PaginatedResponse, WinnerEntry } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

// ── localStorage backing for org-created events ───────────────────────────
// Keyed by institutionId so each org's private events are isolated.
const ORG_EVENTS_KEY = 'org_events';

function loadOrgEvents(): Record<string, Hackathon[]> {
  return loadMock<Record<string, Hackathon[]>>(ORG_EVENTS_KEY, {});
}
function saveOrgEvents(data: Record<string, Hackathon[]>): void {
  saveMock(ORG_EVENTS_KEY, data);
}

// ── Hackathon patch store ─────────────────────────────────────────────────
// Persists mutations (status, isResultsPublished, winners) for ANY event —
// including global mock events that don't live in the org_events store.
// applyHackathonPatch() is layered onto every event read.
const HACKATHON_PATCH_KEY = 'hackathon_patch';

function loadPatches(): Record<string, Partial<Hackathon>> {
  return loadMock<Record<string, Partial<Hackathon>>>(HACKATHON_PATCH_KEY, {});
}
function savePatches(data: Record<string, Partial<Hackathon>>): void {
  saveMock(HACKATHON_PATCH_KEY, data);
}

/** Layer any persisted patch (status / results / winners) onto a base event. */
export function applyHackathonPatch(h: Hackathon): Hackathon {
  const patch = loadPatches()[h.id];
  return patch ? { ...h, ...patch } : h;
}

/** Find the base event record (global mock or org-persisted) by id. */
function resolveBaseHackathon(id: string): Hackathon | undefined {
  const global = mockHackathons.find((h) => h.id === id);
  if (global) return global;
  for (const events of Object.values(loadOrgEvents())) {
    const found = events.find((h) => h.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Persist a partial update for an event and return the merged record. */
export async function patchHackathon(id: string, patch: Partial<Hackathon>): Promise<Hackathon> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const all = loadPatches();
    all[id] = { ...(all[id] ?? {}), ...patch, updatedAt: new Date().toISOString() };
    savePatches(all);
    const base = resolveBaseHackathon(id) ?? mockHackathons[0];
    return { ...base, ...all[id] };
  }
  return api.patch<Hackathon>(`/hackathons/${id}`, patch);
}

/** Organizer declares winners → persist winners, publish results, complete the event. */
export async function declareWinners(id: string, winners: WinnerEntry[]): Promise<Hackathon> {
  if (USE_MOCK) {
    return patchHackathon(id, { winners, isResultsPublished: true, status: 'COMPLETED' });
  }
  return api.post<Hackathon>(`/hackathons/${id}/winners`, { winners });
}

/** Sync helper — returns all persisted events for an institution (patched). */
export function getMockOrgEvents(institutionId: string): Hackathon[] {
  return (loadOrgEvents()[institutionId] ?? []).map(applyHackathonPatch);
}

/** Sync helper — every org-created event across all institutions (patched). */
export function getAllMockOrgEvents(): Hackathon[] {
  return Object.values(loadOrgEvents()).flat().map(applyHackathonPatch);
}

// ── API ────────────────────────────────────────────────────────────────────

export interface GetHackathonsParams {
  status?: string;
  search?: string;
  sort?: 'newest' | 'prize' | 'deadline';
  page?: number;
  pageSize?: number;
}

/** Public browse — private org events are excluded. */
export async function getHackathons(params: GetHackathonsParams = {}): Promise<PaginatedResponse<Hackathon>> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    // Global public events only — strip anything org-private (patched on read)
    let filtered = mockHackathons
      .filter((h) => !h.institutionId || h.accessMode === 'PUBLIC')
      .map(applyHackathonPatch);
    if (params.status && params.status !== 'ALL') {
      filtered = filtered.filter((h) => h.status === params.status);
    }
    if (params.search) {
      const q = params.search.toLowerCase();
      filtered = filtered.filter((h) => h.title.toLowerCase().includes(q) || h.theme?.toLowerCase().includes(q));
    }
    return { data: filtered, total: filtered.length, page: 1, pageSize: 20, hasMore: false };
  }
  const query = new URLSearchParams(params as Record<string, string>).toString();
  return api.get<PaginatedResponse<Hackathon>>(`/hackathons?${query}`);
}

export async function getHackathon(id: string): Promise<Hackathon> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    // Check global mocks first, then localStorage-persisted org events
    const global = mockHackathons.find((h) => h.id === id);
    if (global) return applyHackathonPatch(global);
    for (const events of Object.values(loadOrgEvents())) {
      const found = events.find((h) => h.id === id);
      if (found) return applyHackathonPatch(found);
    }
    return applyHackathonPatch(mockHackathons[0]);
  }
  return api.get<Hackathon>(`/hackathons/${id}`);
}

/**
 * Returns all events for a specific organization (org-private + public created by org).
 * Used by the Admin → Org Events channel.
 */
export async function getOrgHackathons(institutionId: string): Promise<Hackathon[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 350));
    const persisted = loadOrgEvents()[institutionId] ?? [];
    // Also include any mock events that happen to belong to this org
    const fromMock = mockHackathons.filter((h) => h.institutionId === institutionId);
    // Deduplicate by id (persisted wins)
    const persistedIds = new Set(persisted.map((h) => h.id));
    return [...persisted, ...fromMock.filter((h) => !persistedIds.has(h.id))]
      .map(applyHackathonPatch)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
  return api.get<Hackathon[]>(`/institutions/${institutionId}/hackathons`);
}

export async function createHackathon(data: HackathonFormData): Promise<Hackathon> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 600));
    const newId = `hack-${Date.now()}`;
    const prizes = (data.prizes ?? []).map((p, i) => ({ ...p, id: `prize-${i}`, hackathonId: newId }));
    // Generate an event invite token automatically for INVITE_LINK events
    const eventInviteToken = data.accessMode === 'INVITE_LINK'
      ? `evt_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`
      : undefined;
    const base = mockHackathons[0];
    // Only use form values for dates when they are non-empty; fall back to mock defaults
    // so formatDate never receives an empty string (which throws "Invalid time value").
    const safeDate = (val: string | undefined, fallback: string | undefined): string =>
      (val && val.trim()) ? val : (fallback && fallback.trim() ? fallback : new Date().toISOString());
    const newEvent: Hackathon = {
      ...base,
      ...data,
      prizes,
      id: newId,
      status: 'DRAFT',
      // Date fields — guard against empty strings from wizard steps not yet filled
      startDate: safeDate(data.startDate, base.startDate),
      endDate: safeDate(data.endDate, base.endDate),
      submissionDeadline: safeDate(data.submissionDeadline, base.submissionDeadline),
      registrationDeadline: safeDate(base.registrationDeadline, base.registrationDeadline),
      accessMode: data.accessMode ?? 'PUBLIC',
      institutionId: data.institutionId,
      institutionName: data.institutionName,
      eventInviteToken,
      isResultsPublished: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    // Persist org-owned events to localStorage so they survive page reload
    if (data.institutionId) {
      const all = loadOrgEvents();
      all[data.institutionId] = [newEvent, ...(all[data.institutionId] ?? [])];
      saveOrgEvents(all);
    }
    return newEvent;
  }
  return api.post<Hackathon>('/hackathons', data);
}

export async function updateHackathon(id: string, data: Partial<HackathonFormData>): Promise<Hackathon> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    // Try to find and update in org events store
    const all = loadOrgEvents();
    for (const [orgId, events] of Object.entries(all)) {
      const idx = events.findIndex((h) => h.id === id);
      if (idx !== -1) {
        const prizes = data.prizes ? data.prizes.map((p, i) => ({ ...p, id: `prize-${i}`, hackathonId: id })) : events[idx].prizes;
        events[idx] = { ...events[idx], ...data, prizes, updatedAt: new Date().toISOString() };
        all[orgId] = events;
        saveOrgEvents(all);
        return events[idx];
      }
    }
    const h = mockHackathons.find((h) => h.id === id) ?? mockHackathons[0];
    const prizes = data.prizes ? data.prizes.map((p, i) => ({ ...p, id: `prize-${i}`, hackathonId: id })) : h.prizes;
    return { ...h, ...data, prizes, updatedAt: new Date().toISOString() };
  }
  return api.put<Hackathon>(`/hackathons/${id}`, data);
}

export async function publishHackathon(id: string): Promise<Hackathon> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    // Update in org events store if present
    const all = loadOrgEvents();
    for (const [orgId, events] of Object.entries(all)) {
      const idx = events.findIndex((h) => h.id === id);
      if (idx !== -1) {
        events[idx] = { ...events[idx], status: 'PUBLISHED', publishedAt: new Date().toISOString() };
        all[orgId] = events;
        saveOrgEvents(all);
        return events[idx];
      }
    }
    const h = mockHackathons.find((h) => h.id === id) ?? mockHackathons[0];
    return { ...h, status: 'PUBLISHED' };
  }
  return api.patch<Hackathon>(`/hackathons/${id}/publish`, {});
}

export async function deleteHackathon(id: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const all = loadOrgEvents();
    for (const orgId of Object.keys(all)) {
      all[orgId] = all[orgId].filter((h) => h.id !== id);
    }
    saveOrgEvents(all);
    return;
  }
  await api.delete(`/hackathons/${id}`);
}

/**
 * Toggle whether an org event's results/leaderboard are visible to participants.
 * Only HODs/coordinators with `event:publish` can call this.
 */
export async function setHackathonResultsPublished(id: string, institutionId: string, isPublished: boolean): Promise<Hackathon> {
  if (USE_MOCK) {
    // Route through the patch store so it works for global + org events alike.
    return patchHackathon(id, { isResultsPublished: isPublished });
  }
  return api.patch<Hackathon>(`/hackathons/${id}/results-published`, { isPublished });
}

export async function getAnnouncements(hackathonId: string): Promise<Announcement[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return mockAnnouncements.filter((a) => a.hackathonId === hackathonId);
  }
  return api.get<Announcement[]>(`/hackathons/${hackathonId}/announcements`);
}

export async function createAnnouncement(hackathonId: string, data: { title: string; body: string; isPublished: boolean }): Promise<Announcement> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return { id: 'ann-new', hackathonId, ...data, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
  }
  return api.post<Announcement>(`/hackathons/${hackathonId}/announcements`, data);
}
