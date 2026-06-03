import { api } from '@/lib/api';
import { mockHackathons, mockOrganizations } from '@/lib/mock-data';
import type {
  LiveStats, ActivityItem, ModerationFlag, Broadcast, SupportTicket, FeatureFlag,
  AuditEntry, SystemHealth, PlatformAnalytics, Hackathon, BroadcastAudience, BroadcastSeverity,
  FlagStatus, TicketStatus, ReviewEvent,
} from '@/lib/types';

type TicketStatusFilter = TicketStatus | 'ALL';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

// Small deterministic-ish jitter so polling visibly changes numbers.
function jitter(base: number, spread: number) {
  return Math.max(0, Math.round(base + (Math.random() - 0.5) * spread));
}

// Monotonic id generator — Date.now() collides when polling fires twice in the
// same millisecond (StrictMode double-invoke, shared store), producing duplicate
// React keys. A counter guarantees uniqueness.
let _seq = 0;
function uid(prefix: string) {
  return `${prefix}-${Date.now()}-${(_seq += 1)}`;
}

// ─── Live stats (polled) ──────────────────────────────────────────

const auditLog: AuditEntry[] = [
  { id: 'aud-1', actorName: 'Platform Owner', action: 'Approved organization', targetType: 'ORGANIZATION', target: 'Acme Corp', ip: '10.0.0.4', createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: 'aud-2', actorName: 'Ravi Reviewer', action: 'Published event', targetType: 'EVENT', target: 'HealthTech Sprint', ip: '10.0.0.9', createdAt: new Date(Date.now() - 3600000).toISOString() },
];

export function recordAudit(actorName: string, action: string, targetType: string, target: string) {
  auditLog.unshift({
    id: uid('aud'), actorName, action, targetType, target,
    ip: '10.0.0.' + (2 + Math.floor(Math.random() * 50)), createdAt: new Date().toISOString(),
  });
}

export async function getLiveStats(): Promise<LiveStats> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 120));
    return {
      onlineUsers: jitter(1204, 180),
      activeEvents: jitter(12, 4),
      liveSubmissions: jitter(33, 10),
      onlineJudges: jitter(8, 4),
      trafficRpm: jitter(820, 240),
      openFlags: openFlagsCount(),
      pendingApprovals: 2,
    };
  }
  return api.get<LiveStats>('/platform/live-stats').catch(() => ({
    onlineUsers: 0, activeEvents: 0, liveSubmissions: 0, onlineJudges: 0, trafficRpm: 0, openFlags: 0, pendingApprovals: 0,
  }));
}

// ─── Activity feed (polled) ───────────────────────────────────────

const ACTIVITY_SEED: ActivityItem[] = [
  { id: 'a1', kind: 'EVENT_CREATED', text: 'New event "Quantum CTF" created', org: 'MIT', severity: 'info', at: new Date(Date.now() - 30000).toISOString() },
  { id: 'a2', kind: 'FLAGGED_SUBMISSION', text: 'Submission flagged for plagiarism in AI Sprint', org: 'Stanford', severity: 'warning', at: new Date(Date.now() - 120000).toISOString() },
  { id: 'a3', kind: 'REGISTRATION_SPIKE', text: 'Registration spike: 240 sign-ups in 5 min', org: 'NIT Trichy', severity: 'warning', at: new Date(Date.now() - 300000).toISOString() },
  { id: 'a4', kind: 'JUDGE_CONFLICT', text: 'Judge conflict flagged on "GreenTech"', org: 'Default College', severity: 'critical', at: new Date(Date.now() - 600000).toISOString() },
  { id: 'a5', kind: 'EVENT_PUBLISHED', text: 'CyberSec CTF 2025 went live', org: 'Default College', severity: 'info', at: new Date(Date.now() - 900000).toISOString() },
];
const SAMPLES: Omit<ActivityItem, 'id' | 'at'>[] = [
  { kind: 'FLAG_SOLVED', text: 'First blood on "Binary Bandit"', org: 'MIT', severity: 'info' },
  { kind: 'SUSPICIOUS_TEAM', text: 'Two teams sharing an IP detected', org: 'Acme Corp', severity: 'critical' },
  { kind: 'REGISTRATION_SPIKE', text: 'Bot-like registrations blocked', org: 'Stanford', severity: 'warning' },
  { kind: 'EVENT_CREATED', text: 'New event submitted for review', org: 'NIT Trichy', severity: 'info' },
];
let activity = [...ACTIVITY_SEED];

export async function getActivityFeed(): Promise<ActivityItem[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 120));
    // Occasionally prepend a fresh event so the feed feels live.
    if (Math.random() < 0.5) {
      const s = SAMPLES[Math.floor(Math.random() * SAMPLES.length)];
      activity = [{ ...s, id: uid('a'), at: new Date().toISOString() }, ...activity].slice(0, 40);
    }
    return activity;
  }
  return api.get<ActivityItem[]>('/platform/activity').catch(() => []);
}

// ─── Cross-org events + event approval ────────────────────────────

const orgByIndex = ['Default College', 'MIT', 'Acme Corp', 'Stanford'];
function eventOrg(h: Hackathon, i: number) { return orgByIndex[i % orgByIndex.length]; }

export async function getCrossOrgEvents(): Promise<(Hackathon & { org: string })[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return mockHackathons.map((h, i) => ({ ...h, org: eventOrg(h, i) }));
  }
  return api.get<(Hackathon & { org: string })[]>('/platform/events').catch(() => []);
}

// Events awaiting review (mock: synthesize a couple in PENDING_REVIEW).
let reviewQueue: ReviewEvent[] = [
  { id: 'rev-1', title: 'Underground CTF Finals', org: 'Stanford', type: 'CTF', submittedAt: new Date(Date.now() - 7200000).toISOString(), status: 'PENDING_REVIEW' },
  { id: 'rev-2', title: 'AI Grand Prix 2026', org: 'MIT', type: 'AI_COMPETITION', submittedAt: new Date(Date.now() - 18000000).toISOString(), status: 'PENDING_REVIEW' },
];

export async function getEventsForReview(): Promise<ReviewEvent[]> {
  if (USE_MOCK) { await new Promise((r) => setTimeout(r, 250)); return reviewQueue; }
  return api.get<ReviewEvent[]>('/platform/events/review').catch(() => []);
}

export async function approveEvent(id: string, actorName = 'Platform Owner') {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const ev = reviewQueue.find((e) => e.id === id);
    reviewQueue = reviewQueue.filter((e) => e.id !== id);
    if (ev) recordAudit(actorName, 'Approved event', 'EVENT', ev.title);
    return { ok: true };
  }
  return api.post(`/platform/events/${id}/approve`, {});
}

export async function rejectEvent(id: string, reason: string, actorName = 'Platform Owner') {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const ev = reviewQueue.find((e) => e.id === id);
    reviewQueue = reviewQueue.filter((e) => e.id !== id);
    if (ev) recordAudit(actorName, `Rejected event (${reason})`, 'EVENT', ev.title);
    return { ok: true };
  }
  return api.post(`/platform/events/${id}/reject`, { reason });
}

// ─── Moderation ───────────────────────────────────────────────────

let flags: ModerationFlag[] = [
  { id: 'f1', type: 'SUBMISSION', target: 'AI Study Buddy', reason: 'Possible plagiarism', severity: 'HIGH', status: 'OPEN', org: 'Stanford', createdAt: new Date(Date.now() - 3600000).toISOString() },
  { id: 'f2', type: 'TEAM', target: 'Shadow Coders', reason: 'Shared IP across teams', severity: 'CRITICAL', status: 'OPEN', org: 'Acme Corp', createdAt: new Date(Date.now() - 7200000).toISOString() },
  { id: 'f3', type: 'EVENT', target: 'Crypto Bounty', reason: 'Suspicious external links', severity: 'MEDIUM', status: 'REVIEWING', org: 'MIT', createdAt: new Date(Date.now() - 10800000).toISOString() },
  { id: 'f4', type: 'USER', target: 'spam_bot_42', reason: 'Mass registrations', severity: 'HIGH', status: 'OPEN', org: 'NIT Trichy', createdAt: new Date(Date.now() - 14400000).toISOString() },
];
function openFlagsCount() { return flags.filter((f) => f.status === 'OPEN').length; }

export async function getModerationFlags(status?: FlagStatus): Promise<ModerationFlag[]> {
  if (USE_MOCK) { await new Promise((r) => setTimeout(r, 250)); return status ? flags.filter((f) => f.status === status) : flags; }
  const q = status ? `?status=${status}` : '';
  return api.get<ModerationFlag[]>(`/platform/flags${q}`).catch(() => []);
}
export async function resolveFlag(id: string, actorName = 'Platform Moderator') {
  if (USE_MOCK) { await new Promise((r) => setTimeout(r, 300)); const f = flags.find((x) => x.id === id); if (f) { f.status = 'RESOLVED'; recordAudit(actorName, 'Resolved flag', f.type, f.target); } return; }
  await api.post(`/platform/flags/${id}/resolve`, {});
}
export async function dismissFlag(id: string, actorName = 'Platform Moderator') {
  if (USE_MOCK) { await new Promise((r) => setTimeout(r, 300)); const f = flags.find((x) => x.id === id); if (f) { f.status = 'DISMISSED'; recordAudit(actorName, 'Dismissed flag', f.type, f.target); } return; }
  await api.post(`/platform/flags/${id}/dismiss`, {});
}

// ─── Broadcasts ───────────────────────────────────────────────────

let broadcasts: Broadcast[] = [
  { id: 'b1', title: 'Scheduled maintenance', body: 'Platform maintenance Sunday 02:00–03:00 UTC.', audience: 'ALL', severity: 'WARNING', sentAt: new Date(Date.now() - 172800000).toISOString() },
];
export async function getBroadcasts(): Promise<Broadcast[]> {
  if (USE_MOCK) { await new Promise((r) => setTimeout(r, 200)); return broadcasts; }
  return api.get<Broadcast[]>('/platform/broadcasts').catch(() => []);
}
export async function sendBroadcast(input: { title: string; body: string; audience: BroadcastAudience; severity: BroadcastSeverity; audienceLabel?: string }, actorName = 'Platform Owner'): Promise<Broadcast> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const b: Broadcast = { id: uid('b'), ...input, sentAt: new Date().toISOString() };
    broadcasts = [b, ...broadcasts];
    recordAudit(actorName, `Sent ${input.severity} broadcast`, 'SYSTEM', input.title);
    return b;
  }
  return api.post<Broadcast>('/platform/broadcasts', input);
}

// ─── Support ──────────────────────────────────────────────────────

let tickets: SupportTicket[] = [
  { id: 't1', subject: 'Cannot publish event', description: 'Publish button greyed out after review.', category: 'TECHNICAL', status: 'OPEN', priority: 1, org: 'MIT', openedBy: 'Dr. Lin', createdAt: new Date(Date.now() - 3600000).toISOString() },
  { id: 't2', subject: 'Refund for cancelled event', description: 'Need a refund on registration fees.', category: 'PAYMENT', status: 'IN_PROGRESS', priority: 2, org: 'Acme Corp', openedBy: 'R. Daniels', assignedTo: 'Sam Support', createdAt: new Date(Date.now() - 86400000).toISOString() },
  { id: 't3', subject: 'Report abusive participant', description: 'A participant is harassing others in chat.', category: 'ABUSE', status: 'OPEN', priority: 1, org: 'Stanford', openedBy: 'Priya Sharma', createdAt: new Date(Date.now() - 7200000).toISOString() },
];
export async function getSupportTickets(status?: TicketStatusFilter): Promise<SupportTicket[]> {
  if (USE_MOCK) { await new Promise((r) => setTimeout(r, 250)); return status && status !== 'ALL' ? tickets.filter((t) => t.status === status) : tickets; }
  const q = status && status !== 'ALL' ? `?status=${status}` : '';
  return api.get<SupportTicket[]>(`/platform/tickets${q}`).catch(() => []);
}
export async function updateTicket(id: string, patch: Partial<Pick<SupportTicket, 'status' | 'assignedTo'>>, actorName = 'Support Agent'): Promise<void> {
  if (USE_MOCK) { await new Promise((r) => setTimeout(r, 300)); const t = tickets.find((x) => x.id === id); if (t) { Object.assign(t, patch); recordAudit(actorName, 'Updated ticket', 'SYSTEM', t.subject); } return; }
  await api.patch(`/platform/tickets/${id}`, patch);
}

/** Org-side: file a support ticket that escalates into the platform Support queue. */
export async function fileSupportTicket(input: { subject: string; description: string; category: SupportTicket['category']; org: string; openedBy: string }): Promise<SupportTicket> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const t: SupportTicket = {
      id: uid('t'), subject: input.subject, description: input.description, category: input.category,
      status: 'OPEN', priority: 2, org: input.org, openedBy: input.openedBy, createdAt: new Date().toISOString(),
    };
    tickets = [t, ...tickets];
    recordAudit(input.openedBy, 'Filed support ticket', 'SYSTEM', input.subject);
    return t;
  }
  return api.post<SupportTicket>('/platform/tickets', input);
}

// ─── System health (polled) ───────────────────────────────────────

export async function getSystemHealth(): Promise<SystemHealth> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 120));
    return {
      apiUptime: 99.9 + Math.random() * 0.09,
      storageUsedPct: jitter(62, 4),
      apiErrorsPerMin: jitter(3, 6),
      realtimeConnections: jitter(1180, 200),
      queueDepth: jitter(14, 20),
      dbLatencyMs: jitter(28, 14),
    };
  }
  return api.get<SystemHealth>('/platform/health').catch(() => ({
    apiUptime: 100, storageUsedPct: 0, apiErrorsPerMin: 0, realtimeConnections: 0, queueDepth: 0, dbLatencyMs: 0,
  }));
}

// ─── Feature flags ────────────────────────────────────────────────

let flags2: FeatureFlag[] = [
  { key: 'enable_ctf', name: 'Enable CTF globally', description: 'Allow organizations to create CTF events.', enabled: true, scope: 'GLOBAL' },
  { key: 'registrations_open', name: 'Registrations Open', description: 'Master switch for all event registrations.', enabled: true, scope: 'GLOBAL' },
  { key: 'maintenance_mode', name: 'Maintenance Mode', description: 'Show a maintenance banner; pause writes.', enabled: false, scope: 'GLOBAL' },
  { key: 'freeze_scoreboard', name: 'Freeze Scoreboards', description: 'Stop live scoreboard updates platform-wide.', enabled: false, scope: 'GLOBAL' },
  { key: 'new_event_engine', name: 'New Event Engine', description: 'Module-driven event builder.', enabled: true, scope: 'GLOBAL' },
];
export async function getFeatureFlags(): Promise<FeatureFlag[]> {
  if (USE_MOCK) { await new Promise((r) => setTimeout(r, 200)); return flags2; }
  return api.get<FeatureFlag[]>('/platform/flags-config').catch(() => []);
}
export async function toggleFeatureFlag(key: string, actorName = 'Platform Owner'): Promise<FeatureFlag> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 250));
    const f = flags2.find((x) => x.key === key)!;
    f.enabled = !f.enabled;
    recordAudit(actorName, `${f.enabled ? 'Enabled' : 'Disabled'} flag`, 'SYSTEM', f.name);
    return f;
  }
  return api.patch<FeatureFlag>(`/platform/flags-config/${key}`, {});
}

// ─── Audit ────────────────────────────────────────────────────────

export async function getAuditLogs(search?: string): Promise<AuditEntry[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    if (!search) return auditLog;
    const q = search.toLowerCase();
    return auditLog.filter((a) => a.action.toLowerCase().includes(q) || a.target.toLowerCase().includes(q) || a.actorName.toLowerCase().includes(q));
  }
  return api.get<AuditEntry[]>(`/platform/audit${search ? `?q=${encodeURIComponent(search)}` : ''}`).catch(() => []);
}

// ─── Analytics ────────────────────────────────────────────────────

export async function getPlatformAnalytics(): Promise<PlatformAnalytics> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return {
      totalEvents: mockHackathons.length + 24,
      activeColleges: mockOrganizations.filter((o) => o.status === 'ACTIVE').length,
      participationGrowth: [
        { label: 'Jan', value: 320 }, { label: 'Feb', value: 480 }, { label: 'Mar', value: 610 },
        { label: 'Apr', value: 720 }, { label: 'May', value: 980 }, { label: 'Jun', value: 1247 },
      ],
      popularCategories: [
        { label: 'Hackathon', value: 42 }, { label: 'CTF', value: 31 }, { label: 'AI/ML', value: 18 },
        { label: 'Quiz', value: 12 }, { label: 'Pitch', value: 7 },
      ],
      geoSplit: [
        { label: 'India', value: 58 }, { label: 'USA', value: 22 }, { label: 'EU', value: 12 }, { label: 'Other', value: 8 },
      ],
    };
  }
  return api.get<PlatformAnalytics>('/platform/analytics').catch(() => ({
    totalEvents: 0, activeColleges: 0, participationGrowth: [], popularCategories: [], geoSplit: [],
  }));
}

// Stage 14 — real, aggregated analytics from the backend.
import type { PlatformAnalyticsV2, OrgAnalytics } from '@/lib/types';

export const getPlatformAnalyticsV2 = () =>
  api.get<PlatformAnalyticsV2>('/platform/analytics');

export const getOrgAnalytics = (organizationId: string) =>
  api.get<OrgAnalytics>(`/organizations/${organizationId}/analytics`);
