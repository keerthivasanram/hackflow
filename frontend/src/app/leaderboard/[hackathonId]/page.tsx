'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Trophy, Medal, Award, ChevronDown, ChevronUp, Lock, Clock } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { getLeaderboard } from '@/lib/services/leaderboard.service';
import { getHackathon } from '@/lib/services/hackathon.service';
import { useAuthStore } from '@/store/authStore';
import type { LeaderboardEntry, Hackathon } from '@/lib/types';

interface Props { params: Promise<{ hackathonId: string }> }

function Podium({ entries }: { entries: LeaderboardEntry[] }) {
  const [first, second, third] = entries;
  return (
    <div className="mb-8 flex items-end justify-center gap-4">
      {/* 2nd place */}
      {second && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex size-12 items-center justify-center rounded-full bg-zinc-400/10 text-zinc-400">
            <Medal className="size-6" />
          </div>
          <div className="rounded-xl border border-border bg-card px-5 py-4 text-center w-36 h-28 flex flex-col justify-end">
            <p className="text-sm font-semibold text-foreground truncate">{second.submission.projectTitle}</p>
            {second.submission.team && <p className="text-xs text-muted-foreground truncate">{second.submission.team.name}</p>}
            <p className="mt-1 text-lg font-bold text-zinc-400">{second.totalScore.toFixed(1)}</p>
          </div>
          <div className="rounded-b-xl bg-zinc-400/20 w-36 h-6 flex items-center justify-center">
            <span className="text-xs font-bold text-zinc-400">#2</span>
          </div>
        </div>
      )}

      {/* 1st place */}
      {first && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex size-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-400">
            <Trophy className="size-7" />
          </div>
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-5 py-4 text-center w-40 h-36 flex flex-col justify-end">
            <p className="text-sm font-semibold text-foreground truncate">{first.submission.projectTitle}</p>
            {first.submission.team && <p className="text-xs text-muted-foreground truncate">{first.submission.team.name}</p>}
            <p className="mt-1 text-xl font-bold text-amber-400">{first.totalScore.toFixed(1)}</p>
          </div>
          <div className="rounded-b-xl bg-amber-500/20 w-40 h-8 flex items-center justify-center">
            <span className="text-sm font-bold text-amber-400">#1</span>
          </div>
        </div>
      )}

      {/* 3rd place */}
      {third && (
        <div className="flex flex-col items-center gap-2">
          <div className="flex size-12 items-center justify-center rounded-full bg-amber-700/10 text-amber-700">
            <Award className="size-6" />
          </div>
          <div className="rounded-xl border border-border bg-card px-5 py-4 text-center w-36 h-24 flex flex-col justify-end">
            <p className="text-sm font-semibold text-foreground truncate">{third.submission.projectTitle}</p>
            {third.submission.team && <p className="text-xs text-muted-foreground truncate">{third.submission.team.name}</p>}
            <p className="mt-1 text-lg font-bold text-amber-700">{third.totalScore.toFixed(1)}</p>
          </div>
          <div className="rounded-b-xl bg-amber-700/20 w-36 h-5 flex items-center justify-center">
            <span className="text-xs font-bold text-amber-700">#3</span>
          </div>
        </div>
      )}
    </div>
  );
}

function ScoreBreakdown({ entry }: { entry: LeaderboardEntry }) {
  const scores = entry.scores?.[0];
  if (!scores) return null;
  return (
    <div className="mt-2 grid grid-cols-5 gap-1.5 px-1">
      {[
        ['Innovation', scores.innovation],
        ['Technical', scores.technicalComplexity],
        ['UI/UX', scores.uiUx],
        ['Scale', scores.scalability],
        ['Presentation', scores.presentation],
      ].map(([label, val]) => (
        <div key={String(label)} className="text-center rounded-lg surface-inset border border-border/60 py-1.5">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-sm font-bold text-foreground tabular-nums">{val}</p>
        </div>
      ))}
    </div>
  );
}

export default function LeaderboardPage({ params }: Props) {
  const { hackathonId } = use(params);
  const { user } = useAuthStore();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [hackathonTitle, setHackathonTitle] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [hackathon, setHackathon] = useState<Hackathon | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [data, h] = await Promise.all([
          getLeaderboard(hackathonId),
          getHackathon(hackathonId),
        ]);
        setHackathon(h);
        const list = Array.isArray(data) ? data : ((data as { entries?: LeaderboardEntry[] }).entries ?? []);
        setEntries(list);
        const meta = data as { hackathon?: { title?: string } };
        if (!Array.isArray(data) && meta.hackathon?.title) setHackathonTitle(meta.hackathon.title);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [hackathonId]);

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;

  // ── Org-private leaderboard gates ────────────────────────────────────────
  if (hackathon?.institutionId && hackathon.accessMode !== 'PUBLIC') {
    const isOrgMember = user?.institution?.id === hackathon.institutionId;
    if (!isOrgMember) {
      return (
        <AppShell>
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10">
              <Lock className="size-6 text-amber-400" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Private Leaderboard</h1>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              This leaderboard is private to{' '}
              <span className="font-medium text-foreground">{hackathon.institutionName ?? 'the organizing institution'}</span>.
            </p>
          </div>
        </AppShell>
      );
    }
    if (!hackathon.isResultsPublished) {
      return (
        <AppShell>
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-border bg-muted/30">
              <Clock className="size-6 text-muted-foreground" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Results Coming Soon</h1>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              The organizer hasn&apos;t published the results yet. Check back later.
            </p>
          </div>
        </AppShell>
      );
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Leaderboard"
        description={hackathonTitle || undefined}
        breadcrumbs={[
          { label: 'Hackathons', href: '/hackathon' },
          ...(hackathonTitle ? [{ label: hackathonTitle, href: `/hackathon/${hackathonId}` }] : []),
          { label: 'Leaderboard' },
        ]}
      />

      {hackathon?.winners && hackathon.winners.length > 0 && (
        <div className="mb-8 max-w-3xl rounded-xl border border-amber-500/30 bg-amber-500/5 p-5">
          <div className="mb-3 flex items-center gap-2">
            <Trophy className="size-4 text-amber-400" />
            <h2 className="text-sm font-bold text-foreground">Winners</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[...hackathon.winners].sort((a, b) => a.rank - b.rank).map((w) => {
              const medal = w.rank === 1 ? 'text-amber-400' : w.rank === 2 ? 'text-zinc-400' : 'text-amber-700';
              return (
                <div key={w.rank} className="rounded-lg border border-border bg-card p-4">
                  <div className="flex items-center gap-1.5">
                    <Trophy className={`size-4 ${medal}`} />
                    <span className={`text-xs font-bold ${medal}`}>{w.prizeTitle ?? `#${w.rank}`}</span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-foreground truncate">{w.projectTitle}</p>
                  <p className="text-xs text-muted-foreground truncate">{w.teamName}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {entries.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No results yet"
          description="Scores haven't been finalized yet. Check back after judging is complete."
        />
      ) : (
        <div className="max-w-3xl">
          {entries.length >= 3 && <Podium entries={entries.slice(0, 3)} />}

          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 px-5 py-3 border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              <span>Rank</span>
              <span>Project</span>
              <span className="text-right">Score</span>
              <span className="w-6" />
            </div>
            <div className="divide-y divide-border">
              {entries.map((entry, i) => {
                const rank = entry.rank ?? i + 1;
                const isExpanded = expandedId === entry.submission.id;
                const medalColor = rank === 1 ? 'text-amber-400' : rank === 2 ? 'text-zinc-400' : rank === 3 ? 'text-amber-700' : 'text-muted-foreground';
                return (
                  <div key={entry.submission.id}>
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : entry.submission.id)}
                      className="w-full grid grid-cols-[auto_1fr_auto_auto] gap-4 px-5 py-4 hover:bg-muted/40 transition-colors text-left items-center"
                    >
                      <span className={`text-sm font-bold tabular-nums w-8 ${medalColor}`}>#{rank}</span>
                      <div className="min-w-0">
                        <Link
                          href={`/submission/${entry.submission.id}`}
                          className="text-sm font-semibold text-foreground hover:text-primary transition-colors truncate block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {entry.submission.projectTitle}
                        </Link>
                        {entry.submission.team && (
                          <p className="text-xs text-muted-foreground truncate">{entry.submission.team.name}</p>
                        )}
                      </div>
                      <span className="text-base font-bold text-primary tabular-nums">{entry.totalScore.toFixed(1)}<span className="text-xs text-muted-foreground font-normal">/50</span></span>
                      {isExpanded ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
                    </button>
                    {isExpanded && entry.scores && entry.scores.length > 0 && (
                      <div className="px-5 pb-4">
                        <ScoreBreakdown entry={entry} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
