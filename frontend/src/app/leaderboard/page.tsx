'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Trophy, Users, Calendar, ArrowRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { getHackathons, getOrgHackathons } from '@/lib/services/hackathon.service';
import { useAuthStore } from '@/store/authStore';
import { formatDate } from '@/lib/utils';
import type { Hackathon } from '@/lib/types';

export default function LeaderboardBrowserPage() {
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();

  useEffect(() => {
    async function load() {
      try {
        const [completed, judging] = await Promise.all([
          getHackathons({ status: 'COMPLETED' }),
          getHackathons({ status: 'JUDGING' }),
        ]);
        let merged = [...judging.data, ...completed.data];
        // getHackathons already excludes private events from the mock store.
        // But also add org-private events for the current user's org if they have results published.
        if (user?.institution?.id) {
          const orgEvents = await getOrgHackathons(user.institution.id);
          const orgVisible = orgEvents.filter(
            (h) => (h.status === 'COMPLETED' || h.status === 'JUDGING') && h.isResultsPublished,
          );
          merged = [...merged, ...orgVisible];
        }
        const unique = merged.filter((h, i, arr) => arr.findIndex((x) => x.id === h.id) === i);
        setHackathons(unique);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user?.institution?.id]);

  return (
    <AppShell>
      {/* Hero banner */}
      <div className="relative mb-6 overflow-hidden rounded-2xl border border-primary/20 hero-surface p-8 shadow-card">
        <div className="absolute inset-0 grid-bg pointer-events-none" />
        <div className="pointer-events-none absolute -right-24 -top-24 size-56 rounded-full bg-indigo-500/15 blur-[100px]" />
        <div className="pointer-events-none absolute -left-24 -bottom-24 size-56 rounded-full bg-purple-500/15 blur-[100px]" />
        <div className="relative">
          <p className="mono-label-sm text-primary mb-2">// RANKINGS</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">Leaderboards</h1>
          <p className="mt-1.5 text-muted-foreground">See the top teams from completed and ongoing hackathons</p>
        </div>
      </div>

      <PageHeader
        title="All Leaderboards"
        description="Browse rankings by hackathon event."
      />

      {loading ? (
        <LoadingState variant="grid" count={4} />
      ) : hackathons.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No leaderboards yet"
          description="Leaderboards appear once a hackathon enters judging or is completed."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {hackathons.map((h) => (
            <Link
              key={h.id}
              href={`/leaderboard/${h.id}`}
              className="group rounded-xl border border-border bg-card p-5 card-hover"
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 flex-shrink-0">
                  <Trophy className="size-5" />
                </div>
                <StatusBadge status={h.status} size="sm" />
              </div>
              <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                {h.title}
              </h3>
              {h.theme && <p className="text-xs text-muted-foreground mt-0.5">{h.theme}</p>}
              <div className="mt-3 flex items-center gap-3 text-xs text-muted-foreground">
                {h.teamCount !== undefined && (
                  <span className="flex items-center gap-1">
                    <Users className="size-3.5" />{h.teamCount} teams
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="size-3.5" />{formatDate(h.endDate)}
                </span>
              </div>
              <div className="mt-3 flex items-center gap-1 text-xs font-medium text-primary">
                View Rankings <ArrowRight className="size-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
