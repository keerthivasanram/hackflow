'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Lock, Link2, Globe, Plus, Copy, Check, RefreshCw, Pencil,
  Users, BarChart2, CalendarDays, Eye, EyeOff, Loader2, X,
  ExternalLink, Play, Trophy, Flag, Award,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { getOrgHackathons, setHackathonResultsPublished, declareWinners } from '@/lib/services/hackathon.service';
import { getSubmissionsByHackathon } from '@/lib/services/submission.service';
import { createEventInvite, listEventInvites, revokeEventInvite } from '@/lib/services/event-invite.service';
import { pushNotification } from '@/lib/services/notification.service';
import { logActivity } from '@/lib/services/activity.service';
import { usePermissions } from '@/hooks/usePermissions';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import { toast } from '@/store/toastStore';
import { useAuthStore } from '@/store/authStore';
import { formatDate, cn } from '@/lib/utils';
import type { Hackathon, EventInviteLink, Submission, WinnerEntry, Prize } from '@/lib/types';

// ── helpers ─────────────────────────────────────────────────────────────────

function accessModeChip(mode: Hackathon['accessMode']) {
  if (!mode || mode === 'PUBLIC') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
        <Globe className="size-2.5" /> PUBLIC
      </span>
    );
  }
  if (mode === 'ORG_MEMBERS_ONLY') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
        <Lock className="size-2.5" /> ORG ONLY
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
      <Link2 className="size-2.5" /> INVITE LINK
    </span>
  );
}

// ── Invite Link Modal ────────────────────────────────────────────────────────

function InviteLinkModal({
  event,
  institutionId,
  institutionName,
  createdById,
  createdByName,
  onClose,
}: {
  event: Hackathon;
  institutionId: string;
  institutionName: string;
  createdById: string;
  createdByName?: string;
  onClose: () => void;
}) {
  const [links, setLinks] = useState<EventInviteLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expiryDays, setExpiryDays] = useState(7);

  const activeLink = links.find((l) => l.isActive);
  const inviteUrl = activeLink
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/join/event/${activeLink.token}`
    : null;

  useEffect(() => {
    listEventInvites(event.id).then((l) => { setLinks(l); setLoading(false); });
  }, [event.id]);

  async function handleGenerate() {
    setGenerating(true);
    try {
      const link = await createEventInvite({
        eventId: event.id,
        eventTitle: event.title,
        institutionId,
        institutionName,
        createdById,
        createdByName,
        expiresInDays: expiryDays,
      });
      setLinks((prev) => [link, ...prev.map((l) => ({ ...l, isActive: false }))]);
    } finally {
      setGenerating(false);
    }
  }

  async function handleRevoke(id: string) {
    await revokeEventInvite(id);
    setLinks((prev) => prev.map((l) => l.id === id ? { ...l, isActive: false } : l));
  }

  function copyUrl() {
    if (!inviteUrl) return;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-panel">
        {/* header */}
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground">Event Invite Link</h2>
            <p className="mt-0.5 text-xs text-muted-foreground truncate max-w-xs">{event.title}</p>
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <X className="size-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-primary" /></div>
        ) : (
          <>
            {/* Active link display */}
            {activeLink && inviteUrl ? (
              <div className="mb-4 rounded-lg border border-primary/20 bg-primary/5 p-3">
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-primary">Active Invite Link</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 truncate rounded surface-inset px-2 py-1.5 text-xs text-foreground">{inviteUrl}</code>
                  <button
                    onClick={copyUrl}
                    className="btn-copy px-2.5 py-1.5 text-xs font-medium"
                  >
                    {copied ? <Check className="size-3" /> : <Copy className="size-3" />}
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1.5 text-[10px] text-muted-foreground">
                  Expires {formatDate(activeLink.expiresAt)} · Used {activeLink.usedCount}{activeLink.maxUses ? `/${activeLink.maxUses}` : ''} times
                </p>
                <button
                  onClick={() => handleRevoke(activeLink.id)}
                  className="mt-2 text-[10px] text-red-400 hover:text-red-300 transition-colors"
                >
                  Revoke this link
                </button>
              </div>
            ) : (
              <div className="mb-4 rounded-lg border border-border bg-muted/30 p-4 text-center">
                <Link2 className="mx-auto mb-2 size-6 text-muted-foreground" />
                <p className="text-sm text-muted-foreground">No active invite link yet.</p>
                <p className="text-xs text-muted-foreground">Generate one below to share with students.</p>
              </div>
            )}

            {/* Generate new link */}
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Link Expiry</label>
                <div className="flex gap-2">
                  {[7, 30, 90].map((d) => (
                    <button
                      key={d}
                      onClick={() => setExpiryDays(d)}
                      className={cn(
                        'flex-1 rounded-md border px-2 py-1.5 text-xs font-medium transition-colors',
                        expiryDays === d
                          ? 'border-primary/40 bg-primary/10 text-primary'
                          : 'border-border bg-transparent text-muted-foreground hover:border-border/60',
                      )}
                    >
                      {d} days
                    </button>
                  ))}
                </div>
              </div>
              <button
                onClick={handleGenerate}
                disabled={generating}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-primary/30 bg-primary/10 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors disabled:opacity-50"
              >
                {generating ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
                {activeLink ? 'Regenerate Link' : 'Generate Invite Link'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Declare Winners Modal ─────────────────────────────────────────────────────

interface PrizeTier { id: string; title: string; rank: number; }

function WinnerModal({ event, actorId, actorName, organizationId, onClose, onDone }: {
  event: Hackathon;
  actorId: string;
  actorName: string;
  organizationId: string;
  onClose: () => void;
  onDone: (updated: Hackathon) => void;
}) {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // tier rank → selected submissionId
  const [picks, setPicks] = useState<Record<number, string>>({});

  // Prize tiers come from the event's prizes; otherwise default to 1st/2nd/3rd.
  const tiers: PrizeTier[] = (event.prizes && event.prizes.length > 0)
    ? event.prizes.map((p: Prize, i) => ({ id: p.id, title: p.title, rank: i + 1 }))
    : [
        { id: 'rank-1', title: '1st Place', rank: 1 },
        { id: 'rank-2', title: '2nd Place', rank: 2 },
        { id: 'rank-3', title: '3rd Place', rank: 3 },
      ];

  useEffect(() => {
    getSubmissionsByHackathon(event.id)
      .then((subs) => setSubmissions(subs.filter((s) => !s.isDraft)))
      .finally(() => setLoading(false));
  }, [event.id]);

  async function handlePublish() {
    const winners: WinnerEntry[] = tiers
      .filter((t) => picks[t.rank])
      .map((t) => {
        const sub = submissions.find((s) => s.id === picks[t.rank])!;
        return {
          rank: t.rank,
          prizeId: t.id.startsWith('rank-') ? undefined : t.id,
          prizeTitle: t.title,
          teamId: sub.teamId,
          teamName: sub.team?.name ?? 'Team',
          submissionId: sub.id,
          projectTitle: sub.projectTitle,
        };
      });
    if (winners.length === 0) return;
    setSaving(true);
    try {
      const updated = await declareWinners(event.id, winners);
      // Notify each winning team + log the announcement.
      for (const w of winners) {
        pushNotification({
          userId: w.teamId,
          type: 'WINNER_ANNOUNCED',
          message: `${w.teamName} won ${w.prizeTitle} in ${event.title}!`,
          metadata: { hackathonId: event.id, rank: String(w.rank) },
        });
      }
      logActivity({
        organizationId,
        actorId,
        actorName,
        action: `Announced ${winners.length} winner(s) for ${event.title}`,
        targetType: 'HACKATHON',
        targetId: event.id,
      });
      onDone(updated);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-panel">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 className="text-base font-bold text-foreground">Declare Winners</h2>
            <p className="mt-0.5 text-xs text-muted-foreground truncate max-w-xs">{event.title}</p>
          </div>
          <button onClick={onClose} className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <X className="size-4" />
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-8"><Loader2 className="size-5 animate-spin text-primary" /></div>
        ) : submissions.length === 0 ? (
          <div className="rounded-lg border border-border bg-muted/30 p-4 text-center">
            <Trophy className="mx-auto mb-2 size-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">No finalized submissions to choose from yet.</p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
              {tiers.map((t) => (
                <div key={t.id}>
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Trophy className={cn('size-3', t.rank === 1 ? 'text-amber-500' : t.rank === 2 ? 'text-muted-foreground' : 'text-amber-700')} />
                    {t.title}
                  </label>
                  <select
                    value={picks[t.rank] ?? ''}
                    onChange={(e) => setPicks((p) => ({ ...p, [t.rank]: e.target.value }))}
                    className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                  >
                    <option value="">— Select a team —</option>
                    {submissions.map((s) => (
                      <option key={s.id} value={s.id}>{s.team?.name ?? 'Team'} · {s.projectTitle}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <button
              onClick={handlePublish}
              disabled={saving || Object.values(picks).filter(Boolean).length === 0}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2 text-sm font-bold text-white hover:opacity-90 transition-all disabled:opacity-50"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Trophy className="size-4" />}
              Publish &amp; Notify Winners
            </button>
            <p className="mt-2 text-center text-[10px] text-muted-foreground">
              Publishing marks the event COMPLETED and reveals the leaderboard.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

// ── Stat tile ────────────────────────────────────────────────────────────────

function StatTile({ icon: Icon, label, value, tone = 'default' }: {
  icon: React.ElementType; label: string; value: string | number;
  tone?: 'default' | 'emerald' | 'amber' | 'indigo';
}) {
  const iconCls = { default: 'text-muted-foreground', emerald: 'text-primary', amber: 'text-amber-400', indigo: 'text-indigo-400' }[tone];
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <Icon className={cn('size-4 mb-2', iconCls)} />
      <p className="text-xl font-extrabold tabular-nums text-foreground">{value}</p>
      <p className="mono-label-sm text-muted-foreground">{label}</p>
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

export default function AdminOrgEventsPage() {
  const { institution, can } = usePermissions();
  const { user } = useAuthStore();
  const canPublishResults = can('event:publish');
  const canCreate = can('event:create');

  const [events, setEvents] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [inviteModal, setInviteModal] = useState<Hackathon | null>(null);
  const [winnerModal, setWinnerModal] = useState<Hackathon | null>(null);

  const load = useCallback(async () => {
    if (!institution?.id) return;
    setLoading(true);
    try {
      const data = await getOrgHackathons(institution.id);
      setEvents(data);
    } finally {
      setLoading(false);
    }
  }, [institution?.id]);

  useEffect(() => { load(); }, [load]);
  useRefetchOnFocus(load, !loading);

  async function toggleResults(event: Hackathon) {
    if (!institution?.id) return;
    setTogglingId(event.id);
    try {
      const updated = await setHackathonResultsPublished(event.id, institution.id, !event.isResultsPublished);
      setEvents((prev) => prev.map((e) => e.id === updated.id ? updated : e));
      toast.success(updated.isResultsPublished ? 'Results published' : 'Results hidden');
    } catch (e) {
      toast.error('Could not update results', e instanceof Error ? e.message : undefined);
    } finally {
      setTogglingId(null);
    }
  }

  // Computed stats
  const totalEvents = events.length;
  const activeEvents = events.filter((e) => ['ACTIVE', 'JUDGING'].includes(e.status)).length;
  const publishedResults = events.filter((e) => e.isResultsPublished).length;
  const totalRegistrations = events.reduce((sum, e) => sum + (e.registeredCount ?? 0), 0);

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="mb-2">
          <p className="mono-label-sm text-primary">// ORG EVENTS CHANNEL</p>
        </div>
        <PageHeader
          title="Organization Events"
          description={`Private event pipeline for ${institution?.name ?? 'your organization'}. Only members can view, register, and see results.`}
          breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Org Events' }]}
          actions={
            canCreate ? (
              <Link
                href="/hackathon/create"
                className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors"
              >
                <Plus className="size-4" />
                Create Event
              </Link>
            ) : undefined
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile icon={CalendarDays} label="Total Events" value={totalEvents} tone="indigo" />
          <StatTile icon={Play} label="Active Now" value={activeEvents} tone="emerald" />
          <StatTile icon={Users} label="Registrations" value={totalRegistrations} tone="amber" />
          <StatTile icon={BarChart2} label="Results Published" value={publishedResults} tone="emerald" />
        </div>

        {/* Events table */}
        {loading ? (
          <LoadingState variant="spinner" />
        ) : events.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No events yet"
            description="Create your first private org event to get started."
            action={canCreate ? (
              <Link href="/hackathon/create" className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-4 py-2 text-sm font-medium text-primary hover:bg-primary/20 transition-colors">
                <Plus className="size-4" /> Create Event
              </Link>
            ) : undefined}
          />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Event</th>
                  <th className="hidden px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground md:table-cell">Dates</th>
                  <th className="hidden px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground lg:table-cell">Registrations</th>
                  <th className="px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Results</th>
                  <th className="hidden px-4 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground sm:table-cell">Invite Link</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {events.map((event) => (
                  <tr key={event.id} className="group hover:bg-muted/30 transition-colors">
                    {/* Event title + badges */}
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-foreground line-clamp-1">{event.title}</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <StatusBadge status={event.status} />
                          {accessModeChip(event.accessMode)}
                        </div>
                      </div>
                    </td>

                    {/* Dates */}
                    <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                      <span className="text-xs">
                        {formatDate(event.startDate)} → {formatDate(event.endDate)}
                      </span>
                    </td>

                    {/* Registrations */}
                    <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">
                      <span className="tabular-nums text-xs">{event.registeredCount ?? 0}</span>
                    </td>

                    {/* Results toggle */}
                    <td className="px-4 py-3">
                      {canPublishResults ? (
                        <button
                          onClick={() => toggleResults(event)}
                          disabled={togglingId === event.id}
                          className={cn(
                            'flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors border',
                            event.isResultsPublished
                              ? 'border-primary/30 bg-primary/10 text-primary hover:bg-primary/20'
                              : 'border-border bg-muted/30 text-muted-foreground hover:border-border/60',
                          )}
                          title={event.isResultsPublished ? 'Click to hide results' : 'Click to publish results'}
                        >
                          {togglingId === event.id ? (
                            <Loader2 className="size-2.5 animate-spin" />
                          ) : event.isResultsPublished ? (
                            <Eye className="size-2.5" />
                          ) : (
                            <EyeOff className="size-2.5" />
                          )}
                          {event.isResultsPublished ? 'Published' : 'Hidden'}
                        </button>
                      ) : (
                        <span className={cn('text-xs', event.isResultsPublished ? 'text-primary' : 'text-muted-foreground')}>
                          {event.isResultsPublished ? 'Published' : 'Hidden'}
                        </span>
                      )}
                    </td>

                    {/* Invite link button */}
                    <td className="hidden px-4 py-3 sm:table-cell">
                      {event.accessMode && event.accessMode !== 'PUBLIC' && event.institutionId ? (
                        <button
                          onClick={() => setInviteModal(event)}
                          className="flex items-center gap-1.5 rounded-md border border-amber-500/25 bg-amber-500/8 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/15 transition-colors"
                        >
                          <Link2 className="size-3" />
                          Manage Link
                        </button>
                      ) : (
                        <span className="text-[11px] text-muted-foreground">Public</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {canPublishResults && ['JUDGING', 'COMPLETED'].includes(event.status) && (
                          <button
                            onClick={() => setWinnerModal(event)}
                            className="flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] font-medium text-amber-600 dark:text-amber-300 hover:bg-amber-500/20 transition-colors"
                            title="Declare winners"
                          >
                            <Trophy className="size-3" />
                            {event.winners?.length ? 'Edit Winners' : 'Declare Winners'}
                          </button>
                        )}
                        <Link
                          href={`/hackathon/${event.id}`}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          title="View event"
                        >
                          <ExternalLink className="size-3.5" />
                        </Link>
                        {can('event:edit_any') || can('event:edit_own') ? (
                          <Link
                            href={`/hackathon/${event.id}/edit`}
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            title="Edit event"
                          >
                            <Pencil className="size-3.5" />
                          </Link>
                        ) : null}
                        <Link
                          href={`/hackathon/${event.id}/manage/teams`}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          title="Manage registrations"
                        >
                          <Users className="size-3.5" />
                        </Link>
                        <Link
                          href={`/admin/events/${event.id}/challenges`}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          title="Manage challenges (bank assignments)"
                        >
                          <Flag className="size-3.5" />
                        </Link>
                        <Link
                          href={`/admin/events/${event.id}/certificates`}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          title="Certificates"
                        >
                          <Award className="size-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Invite link modal */}
      {inviteModal && institution && (
        <InviteLinkModal
          event={inviteModal}
          institutionId={institution.id}
          institutionName={institution.name}
          createdById={user?.id ?? ''}
          createdByName={user?.name}
          onClose={() => { setInviteModal(null); load(); }}
        />
      )}

      {/* Declare winners modal */}
      {winnerModal && institution && (
        <WinnerModal
          event={winnerModal}
          actorId={user?.id ?? ''}
          actorName={user?.name ?? 'Organizer'}
          organizationId={institution.id}
          onClose={() => setWinnerModal(null)}
          onDone={(updated) => {
            setEvents((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
            setWinnerModal(null);
            toast.success('Winners announced', 'Results are now published and the event is complete.');
          }}
        />
      )}
    </AppShell>
  );
}
