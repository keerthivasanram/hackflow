'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users, Trophy, FileText, Gavel, Megaphone, UserCog, ClipboardCheck,
  ArrowRight, Plus, BarChart3, CalendarDays, Mail, UserPlus, ShieldCheck,
  Inbox, Activity,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/common/ErrorState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DonutChart } from '@/components/common/DonutChart';
import { MiniBars } from '@/components/platform/MiniBars';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { CountUp } from '@/components/common/Counters';
import { usePermissions } from '@/hooks/usePermissions';
import { getAdminStats, type AdminStats } from '@/lib/services/admin.service';
import { getOrgHackathons } from '@/lib/services/hackathon.service';
import { listInvitations } from '@/lib/services/invitation.service';
import { listMemberships } from '@/lib/services/membership.service';
import { getActivityFeed, type ActivityEntry } from '@/lib/services/activity.service';
import { cn, timeAgo } from '@/lib/utils';
import type { Hackathon, HackathonStatus, OrganizationMembership } from '@/lib/types';

interface AdminLink {
  href: string;
  icon: React.ElementType;
  label: string;
  description: string;
  permission?: string;
  anyOf?: string[];
}

const ADMIN_LINKS: AdminLink[] = [
  { href: '/admin/registrations', icon: ClipboardCheck, label: 'Registrations', description: 'Approve & manage sign-ups', anyOf: ['team:approve_registration', 'team:bulk_actions'] },
  { href: '/admin/hackathons', icon: Trophy, label: 'Events', description: 'Manage events & status', anyOf: ['event:edit_any', 'event:view_drafts'] },
  { href: '/admin/submissions', icon: FileText, label: 'Submissions', description: 'Lock/unlock & monitor', permission: 'submission:lock' },
  { href: '/admin/judges', icon: Gavel, label: 'Judges', description: 'Assign judges to events', permission: 'judge:assign_others' },
  { href: '/admin/announcements', icon: Megaphone, label: 'Announcements', description: 'Post event updates', anyOf: ['announcement:broadcast_institution', 'announcement:create'] },
  { href: '/admin/users', icon: Users, label: 'Users', description: 'Manage accounts', permission: 'institution:manage_users' },
  { href: '/admin/roles', icon: UserCog, label: 'Roles & Permissions', description: 'Configure access', permission: 'institution:assign_roles' },
];

const STATUS_LABELS: Partial<Record<HackathonStatus, string>> = {
  DRAFT: 'Draft', PENDING_REVIEW: 'In Review', PUBLISHED: 'Published',
  ACTIVE: 'Active', JUDGING: 'Judging', COMPLETED: 'Completed', REJECTED: 'Rejected',
};

/** Maps ActivityEntry.targetType → a lucide-react icon for the activity feed. */
const ACTIVITY_ICON: Record<string, React.ElementType> = {
  INVITATION: Mail,
  MEMBERSHIP: UserPlus,
  ROLE: ShieldCheck,
  USER: UserPlus,
  HACKATHON: Trophy,
  SUBMISSION: FileText,
  JUDGE: Gavel,
};

function StatCard({ icon: Icon, value, label, tile, iconColor, href }: {
  icon: React.ElementType; value: string | number; label: string; tile: string; iconColor: string; href?: string;
}) {
  const inner = (
    <>
      <div className={cn('inline-flex size-10 items-center justify-center rounded-xl bg-gradient-to-br', tile)}>
        <Icon className={cn('size-[18px]', iconColor)} />
      </div>
      <p className="mt-3 text-display tabular text-3xl text-foreground leading-none">
        {typeof value === 'number' ? <CountUp to={value} /> : value}
      </p>
      <p className="mt-1.5 text-xs text-muted-foreground">{label}</p>
    </>
  );
  return href
    ? (
      <Link
        href={href}
        className="block rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 card-hover shadow-card transition-all"
      >
        {inner}
      </Link>
    )
    : <div className="rounded-xl border border-border bg-card p-4 shadow-card">{inner}</div>;
}

export default function AdminDashboardPage() {
  const { can, canAny, institution, role } = usePermissions();
  const institutionId = institution?.id ?? 'inst-default';

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [events, setEvents] = useState<Hackathon[]>([]);
  const [pendingInviteCount, setPendingInviteCount] = useState(0);
  const [activityFeed, setActivityFeed] = useState<ActivityEntry[]>([]);
  const [recentMembers, setRecentMembers] = useState<OrganizationMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  function load() {
    setLoading(true);
    setError('');
    // Each widget degrades independently — one failing endpoint must not blank the dashboard.
    Promise.all([
      getAdminStats().catch(() => null),
      getOrgHackathons(institutionId).catch(() => []),
      listInvitations(institutionId).catch(() => []),
      getActivityFeed(institutionId).catch(() => []),
      listMemberships(institutionId).catch(() => []),
    ])
      .then(([s, e, invites, feed, members]) => {
        setStats(s);
        const hackathons: Hackathon[] = Array.isArray(e) ? e : [];
        setEvents(hackathons);
        setPendingInviteCount(invites.filter((i) => i.status === 'PENDING').length);
        setActivityFeed(feed.slice(0, 8));
        setRecentMembers(
          members
            .filter((m) => m.status === 'ACTIVE')
            .sort(
              (a, b) =>
                new Date(b.activatedAt ?? b.createdAt).getTime() -
                new Date(a.activatedAt ?? a.createdAt).getTime(),
            )
            .slice(0, 5),
        );
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : 'Failed to load dashboard data.'),
      )
      .finally(() => setLoading(false));
  }

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [institutionId]);

  const isVisible = (l: AdminLink) => {
    if (l.permission) return can(l.permission);
    if (l.anyOf) return canAny(l.anyOf);
    return true;
  };
  const links = ADMIN_LINKS.filter(isVisible);
  const canApprove = canAny(['team:approve_registration', 'team:bulk_actions']);

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;
  if (error) return (
    <AppShell>
      <ErrorState title="Dashboard unavailable" message={error} onRetry={load} />
    </AppShell>
  );

  // Events-by-status breakdown for the bar chart.
  const statusBars = (Object.keys(STATUS_LABELS) as HackathonStatus[])
    .map((s) => ({ label: STATUS_LABELS[s]!, value: events.filter((e) => e.status === s).length }))
    .filter((b) => b.value > 0);

  const activeEvents = events.filter((e) => e.status === 'ACTIVE' || e.status === 'PUBLISHED').slice(0, 5);

  const totalHackathons = stats?.totalHackathons ?? 0;
  const activeHackathons = stats?.activeHackathons ?? 0;
  const donutPct = totalHackathons > 0 ? Math.round((activeHackathons / totalHackathons) * 100) : 0;

  return (
    <AppShell>
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold tracking-[0.18em] uppercase text-primary mb-2">// Organization</span>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-display text-3xl text-foreground">
              {institution?.name ?? 'Organization'} <span className="text-gradient-electric">Control</span>
            </h1>
            {role?.name && (
              <span className="rounded-md border border-primary/30 bg-brand-soft px-2 py-0.5 mono-label-sm text-accent-foreground">
                {role.name}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Run your institution&apos;s events, people, and operations.
          </p>
        </div>
        {can('event:create') && (
          <Link
            href="/hackathon/create"
            className="flex items-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold active:scale-[0.98]"
          >
            <Plus className="size-4" /> Create event
          </Link>
        )}
      </div>

      {/* Stat row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 mb-6">
        {canApprove && (
          <StatCard
            icon={Inbox}
            value={pendingInviteCount}
            label="Pending Invites"
            tile="from-amber-500/20 to-orange-500/[0.08]"
            iconColor="text-amber-500"
            href="/admin/roles"
          />
        )}
        <StatCard
          icon={Users}
          value={(stats?.totalUsers ?? 0).toLocaleString()}
          label="Total Users"
          tile="from-blue-500/20 to-indigo-500/[0.08]"
          iconColor="text-blue-500"
        />
        <StatCard
          icon={CalendarDays}
          value={stats?.totalHackathons ?? 0}
          label="Events"
          tile="from-indigo-500/20 to-violet-500/[0.08]"
          iconColor="text-indigo-500"
        />
        <StatCard
          icon={FileText}
          value={stats?.totalSubmissions ?? 0}
          label="Submissions"
          tile="from-violet-500/20 to-fuchsia-500/[0.08]"
          iconColor="text-violet-500"
        />
        <StatCard
          icon={Gavel}
          value={stats?.activeJudges ?? 0}
          label="Active Judges"
          tile="from-purple-500/20 to-fuchsia-500/[0.08]"
          iconColor="text-purple-500"
        />
      </div>

      {/* Body: main column + right rail */}
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        {/* ── Main column ── */}
        <div className="space-y-4 min-w-0">
          {/* Manage quick-links */}
          <section>
            <h2 className="mono-label-sm text-muted-foreground mb-3">Manage</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {links.map(({ href, icon: Icon, label, description }) => (
                <Link
                  key={href}
                  href={href}
                  className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary/40 hover:shadow-card transition-all"
                >
                  <div className="flex size-9 flex-shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground truncate">{description}</p>
                  </div>
                  <ArrowRight className="size-4 text-subtle group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                </Link>
              ))}
            </div>
          </section>

          {/* Events by status */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="mb-4 flex items-center gap-2">
              <BarChart3 className="size-4 text-primary" />
              <h2 className="text-sm font-bold text-foreground">Events by Status</h2>
            </div>
            {statusBars.length > 0 ? (
              <MiniBars data={statusBars} accent="emerald" />
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">No events yet.</p>
            )}
          </section>

          {/* Active / published events */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="size-4 text-primary" />
                <h2 className="text-sm font-bold text-foreground">Active &amp; Published Events</h2>
              </div>
              <Link href="/admin/hackathons" className="mono-label-sm text-muted-foreground hover:text-primary transition-colors">
                VIEW ALL →
              </Link>
            </div>
            {activeEvents.length > 0 ? (
              <div className="divide-y divide-border">
                {activeEvents.map((e) => (
                  <div key={e.id} className="flex items-center gap-3 py-2.5 first:pt-0">
                    <div className="flex size-8 flex-shrink-0 items-center justify-center rounded-lg bg-brand-soft text-primary">
                      <Trophy className="size-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-foreground truncate">{e.title}</p>
                      <p className="text-[11px] text-muted-foreground">{e.teamCount ?? 0} teams</p>
                    </div>
                    <StatusBadge status={e.status as HackathonStatus} size="sm" />
                    <Link
                      href={`/hackathon/${e.id}/manage/teams`}
                      className="flex-shrink-0 rounded-md border border-border px-2.5 py-1 text-xs font-medium text-primary hover:bg-brand-soft hover:border-primary/30 transition-all"
                    >
                      Manage
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-sm text-muted-foreground">No active events.</p>
            )}
          </section>
        </div>

        {/* ── Right rail ── */}
        <div className="space-y-4">
          {/* Institution snapshot */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="mono-label-sm text-muted-foreground mb-4">Institution Snapshot</h2>
            <div className="flex items-center gap-4">
              <DonutChart value={donutPct} size={96} stroke={8}>
                <span className="text-lg font-extrabold text-foreground tabular-nums">{donutPct}%</span>
                <span className="text-[9px] uppercase tracking-wider text-muted-foreground">Active</span>
              </DonutChart>
              <div className="flex-1 space-y-2.5">
                {[
                  { label: 'Total Users', value: (stats?.totalUsers ?? 0).toLocaleString() },
                  { label: 'Total Events', value: stats?.totalHackathons ?? 0 },
                  { label: 'Active Now', value: stats?.activeHackathons ?? 0 },
                ].map((r) => (
                  <div key={r.label} className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">{r.label}</span>
                    <span className="text-sm font-bold text-foreground tabular-nums">{r.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 border-t border-border pt-3 flex items-center gap-1 text-[11px]">
              <Users className="size-3 text-primary" />
              <span className="font-semibold text-primary">{recentMembers.length}</span>
              <span className="text-muted-foreground">active members in org</span>
            </div>
          </section>

          {/* Activity feed */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card">
            <h2 className="mb-3 text-sm font-bold text-foreground flex items-center gap-2">
              <Activity className="size-4 text-primary" /> Recent Activity
            </h2>
            {activityFeed.length > 0 ? (
              <div className="space-y-3">
                {activityFeed.map((entry) => {
                  const Icon = ACTIVITY_ICON[entry.targetType] ?? Activity;
                  return (
                    <div key={entry.id} className="flex items-start gap-2.5">
                      <div className="flex size-6 flex-shrink-0 items-center justify-center rounded-md bg-brand-soft text-primary mt-0.5">
                        <Icon className="size-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-foreground leading-snug">{entry.action}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {entry.actorName} · {timeAgo(entry.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="py-4 text-center text-xs text-muted-foreground">No activity recorded yet.</p>
            )}
          </section>

          {/* Recent members */}
          <section className="rounded-xl border border-border bg-card p-5 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-bold text-foreground flex items-center gap-2">
                <UserPlus className="size-4 text-primary" /> Recent Members
              </h2>
              <Link href="/admin/users" className="mono-label-sm text-muted-foreground hover:text-primary transition-colors">
                VIEW ALL →
              </Link>
            </div>
            {recentMembers.length > 0 ? (
              <div className="divide-y divide-border">
                {recentMembers.map((m) => (
                  <div key={m.id} className="flex items-center gap-3 py-2.5 first:pt-0">
                    <AvatarWithFallback
                      name={m.userName ?? m.userEmail ?? '?'}
                      size="sm"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-foreground truncate">
                        {m.userName ?? m.userEmail ?? 'Unknown'}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">{m.roleName}</p>
                    </div>
                    <p className="text-[11px] text-muted-foreground flex-shrink-0">
                      {timeAgo(m.activatedAt ?? m.createdAt)}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-3 text-center text-xs text-muted-foreground">No active members yet.</p>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
