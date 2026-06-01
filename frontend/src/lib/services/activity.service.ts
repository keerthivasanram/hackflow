import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';
const KEY = 'activity_log';

/**
 * Org-scoped operational activity stream (distinct from user-facing notifications).
 * Append-only log of who did what — feeds audit, moderation, and analytics.
 * Mirrors the platform `recordAudit` pattern, scoped to an organization.
 */
export interface ActivityEntry {
  id: string;
  organizationId: string;
  actorId?: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Record<string, string>;
  createdAt: string;
}

function all(): ActivityEntry[] {
  return loadMock<ActivityEntry[]>(KEY, []);
}

export interface LogActivityInput {
  organizationId: string;
  actorId?: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId?: string;
  metadata?: Record<string, string>;
}

export function logActivity(input: LogActivityInput): ActivityEntry {
  const entry: ActivityEntry = {
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
    ...input,
  };
  if (USE_MOCK) {
    saveMock(KEY, [entry, ...all()].slice(0, 200));
  } else {
    void api.post('/activity', input).catch(() => {});
  }
  return entry;
}

export async function getActivityFeed(organizationId: string): Promise<ActivityEntry[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return all().filter((a) => a.organizationId === organizationId);
  }
  return api.get<ActivityEntry[]>(`/activity?organizationId=${encodeURIComponent(organizationId)}`);
}
