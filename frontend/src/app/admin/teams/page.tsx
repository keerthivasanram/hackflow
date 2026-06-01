'use client';

import { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ChevronRight, Users } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { getAdminTeams, type AdminTeam } from '@/lib/services/admin.service';
import { cn } from '@/lib/utils';
import type { RegistrationStatus } from '@/lib/types';

const REG_STATUS: Record<RegistrationStatus, { label: string; cls: string }> = {
  PENDING:    { label: 'Pending',    cls: 'bg-amber-500/10 text-amber-300 border-amber-500/30' },
  APPROVED:   { label: 'Approved',   cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
  WAITLISTED: { label: 'Waitlisted', cls: 'bg-blue-500/10 text-blue-300 border-blue-500/30' },
  REJECTED:   { label: 'Rejected',   cls: 'bg-red-500/10 text-red-300 border-red-500/30' },
  WITHDRAWN:  { label: 'Withdrawn',  cls: 'bg-muted text-muted-foreground border-border' },
};

export default function AdminTeamsPage() {
  const router = useRouter();
  const [teams, setTeams] = useState<AdminTeam[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [hackathonFilter, setHackathonFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<RegistrationStatus | 'ALL'>('ALL');

  useEffect(() => {
    getAdminTeams().then(setTeams).finally(() => setLoading(false));
  }, []);

  // Unique hackathons derived from loaded teams
  const hackathons = useMemo(() => {
    const map = new Map<string, string>();
    teams.forEach((t) => {
      if (t.hackathon) map.set(t.hackathonId, t.hackathon.title);
    });
    return Array.from(map.entries()).map(([id, title]) => ({ id, title }));
  }, [teams]);

  const filtered = useMemo(() => {
    let list = teams;
    if (hackathonFilter !== 'ALL') list = list.filter((t) => t.hackathonId === hackathonFilter);
    if (statusFilter !== 'ALL') list = list.filter((t) => t.registrationStatus === statusFilter);
    if (search) {
      const q = search.toLowerCase();
      list = list.filter((t) => {
        const leaderName = t.members.find((m) => m.isLeader)?.user.name ?? '';
        return t.name.toLowerCase().includes(q) || leaderName.toLowerCase().includes(q);
      });
    }
    return list;
  }, [teams, hackathonFilter, statusFilter, search]);

  // Stats
  const totalTeams = teams.length;
  const withSubmissions = teams.filter((t) => !!t.submissionId).length;
  const avgSize = teams.length > 0
    ? (teams.reduce((s, t) => s + t.members.length, 0) / teams.length).toFixed(1)
    : '—';

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;

  return (
    <AppShell>
      <PageHeader
        title="Teams"
        description="All teams registered across hackathons."
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Teams' }]}
      />

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          { label: 'Total Teams',       value: totalTeams },
          { label: 'With Submissions',  value: withSubmissions },
          { label: 'Avg. Team Size',    value: avgSize },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-lg border border-border bg-card shadow-card p-3.5">
            <p className="text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-bold text-foreground tabular-nums leading-none">{value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search team or leader…"
            className="w-full rounded-md border border-border bg-input pl-8 pr-3 py-1.5 text-[12px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-ring/20"
          />
        </div>

        {/* Hackathon filter */}
        <div className="flex gap-1.5 flex-wrap">
          <button
            onClick={() => setHackathonFilter('ALL')}
            className={cn('rounded border px-2.5 py-1 text-[11px] font-medium transition-colors',
              hackathonFilter === 'ALL'
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-border text-muted-foreground hover:border-border hover:text-foreground')}
          >
            All Events
          </button>
          {hackathons.map((h) => (
            <button
              key={h.id}
              onClick={() => setHackathonFilter(h.id)}
              className={cn('rounded border px-2.5 py-1 text-[11px] font-medium transition-colors max-w-[160px] truncate',
                hackathonFilter === h.id
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:border-border hover:text-foreground')}
            >
              {h.title.split(' ').slice(0, 3).join(' ')}
            </button>
          ))}
        </div>

        {/* Status filter */}
        <div className="flex gap-1 ml-auto">
          {(['ALL', 'APPROVED', 'PENDING', 'WAITLISTED'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn('rounded border px-2.5 py-1 text-[11px] font-medium transition-colors',
                statusFilter === s
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:border-border hover:text-foreground')}
            >
              {s === 'ALL' ? 'All' : REG_STATUS[s].label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-lg border border-border bg-card shadow-card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/70">
              <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">Team</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">Hackathon</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">Members</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">Leader</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">Submission</th>
              <th className="px-3.5 py-2.5 text-left text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">Reg. Status</th>
              <th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((team) => {
              const leader = team.members.find((m) => m.isLeader);
              const previewMembers = team.members.slice(0, 3);
              return (
                <tr
                  key={team.id}
                  onClick={() => router.push(`/admin/teams/${team.id}`)}
                  className="border-t border-border hover:bg-muted/60 cursor-pointer transition-colors"
                >
                  {/* Team name + avatar stack */}
                  <td className="px-3.5 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex -space-x-1.5 flex-shrink-0">
                        {previewMembers.map((m) => (
                          <AvatarWithFallback key={m.id} name={m.user.name} avatarUrl={m.user.avatarUrl} size="xs" />
                        ))}
                        {team.members.length > 3 && (
                          <span className="flex size-5 items-center justify-center rounded-full bg-muted border border-card text-[8px] font-bold text-muted-foreground">
                            +{team.members.length - 3}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-[13px] font-semibold text-foreground leading-tight">{team.name}</p>
                        {team.isOpen && (
                          <span className="text-[10px] text-muted-foreground">Open to join</span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Hackathon */}
                  <td className="px-3.5 py-3">
                    {team.hackathon ? (
                      <div className="flex items-center gap-2">
                        <StatusBadge status={team.hackathon.status} size="sm" />
                        <span className="text-[12px] text-foreground truncate max-w-[160px]">
                          {team.hackathon.title}
                        </span>
                      </div>
                    ) : (
                      <span className="text-[12px] text-muted-foreground">—</span>
                    )}
                  </td>

                  {/* Members count */}
                  <td className="px-3.5 py-3">
                    <div className="flex items-center gap-1.5">
                      <Users className="size-3 text-muted-foreground" />
                      <span className="text-[12px] text-foreground tabular-nums">{team.members.length}</span>
                      {team.isComplete && (
                        <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-400">
                          FULL
                        </span>
                      )}
                    </div>
                  </td>

                  {/* Leader */}
                  <td className="px-3.5 py-3">
                    {leader ? (
                      <div className="flex items-center gap-1.5">
                        <AvatarWithFallback name={leader.user.name} avatarUrl={leader.user.avatarUrl} size="xs" />
                        <span className="text-[12px] text-foreground">{leader.user.name}</span>
                      </div>
                    ) : (
                      <span className="text-[12px] text-muted-foreground">—</span>
                    )}
                  </td>

                  {/* Submission status */}
                  <td className="px-3.5 py-3">
                    {team.submissionId ? (
                      <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                        Submitted
                      </span>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">—</span>
                    )}
                  </td>

                  {/* Reg status */}
                  <td className="px-3.5 py-3">
                    <span className={cn('rounded border px-2 py-0.5 text-[10px] font-medium', REG_STATUS[team.registrationStatus].cls)}>
                      {REG_STATUS[team.registrationStatus].label}
                    </span>
                  </td>

                  {/* Arrow */}
                  <td className="px-2 py-3">
                    <ChevronRight className="size-3.5 text-muted-foreground" />
                  </td>
                </tr>
              );
            })}

            {filtered.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-12 text-center">
                  <p className="text-sm text-muted-foreground">No teams match the current filters.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
