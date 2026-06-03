'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Trophy, Users, Calendar, ArrowRight } from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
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
    <BrowseShell>
      {/* Hero */}
      <section className="relative mb-8 overflow-hidden rounded-2xl border border-border p-8 sm:p-10">
        <div className="absolute inset-0 mesh-hero opacity-80 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative">
          <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">// Rankings</span>
          <h1 className="mt-3 text-display text-4xl sm:text-5xl text-foreground leading-[1.05]">
            All <span className="text-gradient-electric">leaderboards</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm text-muted-foreground">
            Pick an event to see live or final rankings. Every flag, every score, every place.
          </p>
        </div>
      </section>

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
          {hackathons.map((h, i) => (
            <Link
              key={h.id}
              href={`/leaderboard/${h.id}`}
              className="group block rounded-xl border border-border bg-card p-5 tilt-hover count-rise"
              style={{ animationDelay: `${Math.min(i, 12) * 50}ms` }}
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-amber-500/10 text-amber-500 flex-shrink-0">
                  <Trophy className="size-5" />
                </div>
                <StatusBadge status={h.status} size="sm" />
              </div>
              <h3 className="text-display text-base text-foreground group-hover:text-primary transition-colors line-clamp-2 leading-tight">
                {h.title}
              </h3>
              {h.theme && <p className="text-xs text-muted-foreground mt-1">{h.theme}</p>}
              <div className="mt-3 flex items-center gap-4 text-xs text-muted-foreground tabular">
                {h.teamCount !== undefined && (
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3.5" />{h.teamCount} teams
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <Calendar className="size-3.5" />{formatDate(h.endDate)}
                </span>
              </div>
              <div className="mt-4 flex items-center gap-1 text-xs font-bold tracking-wider uppercase text-primary">
                View rankings <ArrowRight className="size-3.5 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </BrowseShell>
  );
}
