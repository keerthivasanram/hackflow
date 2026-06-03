'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Search, ExternalLink, Trophy, Loader2, Rocket, Play, Gavel, Flag, CheckCircle2,
  Pencil, Users as UsersIcon, Puzzle, MoreHorizontal,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { getAllHackathons, setHackathonStatus } from '@/lib/services/admin.service';
import { usePermissions } from '@/hooks/usePermissions';
import { formatDate, cn } from '@/lib/utils';
import type { Hackathon, HackathonStatus } from '@/lib/types';

const STATUS_OPTS: { label: string; value: string }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Draft', value: 'DRAFT' },
  { label: 'In Review', value: 'PENDING_REVIEW' },
  { label: 'Published', value: 'PUBLISHED' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Judging', value: 'JUDGING' },
  { label: 'Completed', value: 'COMPLETED' },
  { label: 'Rejected', value: 'REJECTED' },
];

// Allowed forward status transitions from each state, with the action's verb/icon.
const TRANSITIONS: Partial<Record<HackathonStatus, { to: HackathonStatus; label: string; icon: React.ElementType; tone: string }[]>> = {
  DRAFT: [{ to: 'PUBLISHED', label: 'Publish', icon: Rocket, tone: 'emerald' }],
  PENDING_REVIEW: [{ to: 'PUBLISHED', label: 'Publish', icon: Rocket, tone: 'emerald' }],
  PUBLISHED: [
    { to: 'ACTIVE', label: 'Start', icon: Play, tone: 'emerald' },
    { to: 'REJECTED', label: 'Cancel', icon: Flag, tone: 'red' },
  ],
  ACTIVE: [{ to: 'JUDGING', label: 'Move to Judging', icon: Gavel, tone: 'amber' }],
  JUDGING: [{ to: 'COMPLETED', label: 'Complete', icon: CheckCircle2, tone: 'emerald' }],
};

const TONE_CLS: Record<string, string> = {
  emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20',
  amber: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/20',
  red: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300 hover:bg-red-500/20',
};

export default function AdminHackathonsPage() {
  const { can, canAny } = usePermissions();
  const canManageStatus = canAny(['event:publish', 'event:edit_any']);
  const canEdit = canAny(['event:edit_any', 'event:edit_own']);
  // Stage 6 reshape: cross-org listing is platform-team only. Org HODs should
  // use /admin/events (own-org) instead. Block direct navigation.
  const isPlatform = canAny(['platform:view_telemetry', 'platform:manage_institutions']);
  if (!isPlatform) {
    return (
      <AppShell>
        <EmptyState
          icon={Trophy}
          title="Not available for organization admins"
          description="Cross-organization event listings are managed by the platform team. Use 'Org Events' in the sidebar to manage your institution's events."
        />
      </AppShell>
    );
  }

  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await getAllHackathons({ search, status: statusFilter === 'ALL' ? undefined : statusFilter });
        setHackathons(data.data ?? data);
      } finally {
        setLoading(false);
      }
    }
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search, statusFilter]);

  async function transition(id: string, to: HackathonStatus) {
    setBusy(id);
    try {
      await setHackathonStatus(id, to);
      setHackathons((hs) => hs.map((h) => (h.id === id ? { ...h, status: to } : h)));
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Events"
        description="View, manage, and maintain every event in your institution."
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Events' }]}
        actions={
          can('event:create') ? (
            <Link
              href="/hackathon/create"
              className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all"
            >
              Create Event
            </Link>
          ) : undefined
        }
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center max-w-5xl">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search events..."
            className="w-full rounded-lg border border-border bg-input pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_OPTS.map((s) => (
            <button
              key={s.value}
              onClick={() => setStatusFilter(s.value)}
              className={cn(
                'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                statusFilter === s.value ? 'bg-brand text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState variant="list" count={6} />
      ) : hackathons.length === 0 ? (
        <EmptyState icon={Trophy} title="No events found" description="Try adjusting filters or create a new event." />
      ) : (
        <div className="max-w-5xl space-y-3">
          {hackathons.map((h) => {
            const actions = TRANSITIONS[h.status as HackathonStatus] ?? [];
            return (
              <div key={h.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-foreground truncate">{h.title}</p>
                      <StatusBadge status={h.status as HackathonStatus} size="sm" />
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-muted-foreground">
                      {h.theme && <span>{h.theme}</span>}
                      <span>{h.teamCount ?? 0} teams</span>
                      <span className="text-muted-foreground">Deadline {formatDate(h.submissionDeadline)}</span>
                    </div>
                  </div>
                  <Link href={`/hackathon/${h.id}`} className="rounded p-1 text-muted-foreground hover:text-primary transition-colors" title="View event">
                    <ExternalLink className="size-4" />
                  </Link>
                </div>

                {/* Action bar */}
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                  {/* Status transitions */}
                  {canManageStatus && actions.map((a) => {
                    const Icon = a.icon;
                    return (
                      <button
                        key={a.to}
                        onClick={() => transition(h.id, a.to)}
                        disabled={busy === h.id}
                        className={cn('flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50', TONE_CLS[a.tone])}
                      >
                        {busy === h.id ? <Loader2 className="size-3.5 animate-spin" /> : <Icon className="size-3.5" />} {a.label}
                      </button>
                    );
                  })}
                  {canManageStatus && actions.length === 0 && (
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground"><MoreHorizontal className="size-3.5" /> No status actions</span>
                  )}

                  {/* Manage links */}
                  <div className="ml-auto flex items-center gap-1.5">
                    {canEdit && (
                      <Link href={`/hackathon/${h.id}/edit`} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors">
                        <Pencil className="size-3.5" /> Edit
                      </Link>
                    )}
                    <Link href={`/hackathon/${h.id}/manage/teams`} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors">
                      <UsersIcon className="size-3.5" /> Teams
                    </Link>
                    <Link href={`/hackathon/${h.id}/manage/challenges`} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors">
                      <Puzzle className="size-3.5" /> Challenges
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
