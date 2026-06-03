'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  Trophy, Medal, Award, ChevronDown, ChevronUp, Lock, Clock, ArrowLeft,
} from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { getLeaderboard } from '@/lib/services/leaderboard.service';
import { getHackathon } from '@/lib/services/hackathon.service';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import type { LeaderboardEntry, Hackathon } from '@/lib/types';

interface Props { params: Promise<{ hackathonId: string }> }

// ── Podium (top 3) ──────────────────────────────────────────────────
function Podium({ entries }: { entries: LeaderboardEntry[] }) {
  const [first, second, third] = entries;

  // 2nd · 1st · 3rd ordering reads as a podium silhouette.
  const slots: Array<{ entry: LeaderboardEntry | undefined; rank: 1 | 2 | 3 }> = [
    { entry: second, rank: 2 },
    { entry: first,  rank: 1 },
    { entry: third,  rank: 3 },
  ];

  return (
    <div className="mb-10 grid grid-cols-3 items-end gap-3 sm:gap-5 max-w-4xl mx-auto">
      {slots.map(({ entry, rank }, i) => {
        if (!entry) return <div key={rank} />;
        const isFirst = rank === 1;
        const cardCls = isFirst
          ? 'rounded-xl border border-primary/40 bg-card shadow-panel glow-electric'
          : 'rounded-xl border border-border bg-card shadow-card';
        const medalIconCls = rank === 1 ? 'text-amber-500' : rank === 2 ? 'text-zinc-400' : 'text-amber-700';
        const medalBgCls   = rank === 1 ? 'bg-amber-500/10' : rank === 2 ? 'bg-zinc-400/10' : 'bg-amber-700/10';
        const heightCls    = rank === 1 ? 'h-40 sm:h-44' : rank === 2 ? 'h-32 sm:h-36' : 'h-28 sm:h-32';
        const MedalIcon    = rank === 1 ? Trophy : rank === 2 ? Medal : Award;

        return (
          <div
            key={rank}
            className="flex flex-col items-center gap-2 count-rise"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className={cn('flex size-14 items-center justify-center rounded-full', medalBgCls, medalIconCls)}>
              <MedalIcon className={rank === 1 ? 'size-7' : 'size-6'} />
            </div>
            <div className={cn('w-full px-3 py-4 sm:px-5 flex flex-col justify-end text-center', cardCls, heightCls)}>
              <p className="text-sm font-bold text-foreground truncate">{entry.submission.projectTitle}</p>
              {entry.submission.team && (
                <p className="mt-0.5 text-[11px] text-muted-foreground truncate">{entry.submission.team.name}</p>
              )}
              <p className={cn('mt-2 text-display tabular', isFirst ? 'text-3xl text-gradient-electric' : `text-2xl ${medalIconCls}`)}>
                {entry.totalScore.toFixed(1)}
              </p>
            </div>
            <div className={cn('w-full rounded-b-xl flex items-center justify-center font-bold tabular',
              rank === 1 ? 'h-9 gradient-electric text-white text-base'
              : rank === 2 ? 'h-7 bg-zinc-400/20 text-zinc-500 text-sm'
              : 'h-6 bg-amber-700/20 text-amber-700 text-xs')}>
              #{rank}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── Score breakdown (expandable row) ─────────────────────────────────
function ScoreBreakdown({ entry }: { entry: LeaderboardEntry }) {
  // Prefer multi-judge averages when available; fall back to the first judge's score.
  const avg = entry.criterionAverages;
  const fallback = entry.scores?.[0];
  if (!avg && !fallback) return null;

  const rows: Array<[string, number]> = avg
    ? [
        ['Innovation',   avg.innovation],
        ['Technical',    avg.technicalComplexity],
        ['UI/UX',        avg.uiUx],
        ['Scale',        avg.scalability],
        ['Presentation', avg.presentation],
      ]
    : [
        ['Innovation',   fallback?.innovation ?? 0],
        ['Technical',    fallback?.technicalComplexity ?? 0],
        ['UI/UX',        fallback?.uiUx ?? 0],
        ['Scale',        fallback?.scalability ?? 0],
        ['Presentation', fallback?.presentation ?? 0],
      ];

  const judgeCount = entry.judgeCount ?? entry.scores?.length ?? 0;
  const stdDev = entry.scoreStdDev ?? 0;
  const outliers = (entry.outlierScoreIds?.length ?? 0);
  const consensusLabel = stdDev === 0
    ? 'unanimous'
    : stdDev < 3
      ? 'tight consensus'
      : stdDev < 6
        ? 'mixed views'
        : 'judges split';
  const consensusCls = stdDev < 3
    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : stdDev < 6
      ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
      : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300';

  return (
    <div className="mt-2 space-y-3 px-1">
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
        {rows.map(([label, val]) => (
          <div key={label} className="rounded-lg surface-inset border border-border/60 py-2 text-center">
            <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground">{label}</p>
            <p className="mt-1 text-display tabular text-base text-foreground">{val.toFixed(1)}</p>
          </div>
        ))}
      </div>

      {judgeCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-muted-foreground tabular">
          <span className={cn('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase', consensusCls)}>
            {consensusLabel}
          </span>
          <span>·</span>
          <span>{judgeCount} {judgeCount === 1 ? 'judge' : 'judges'}</span>
          {judgeCount > 1 && <><span>·</span><span>σ {stdDev.toFixed(1)}</span></>}
          {outliers > 0 && (
            <>
              <span>·</span>
              <span className="text-amber-600 dark:text-amber-400">{outliers} outlier{outliers === 1 ? '' : 's'} flagged</span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function LeaderboardPage({ params }: Props) {
  const { hackathonId } = use(params);
  const { user } = useAuthStore();
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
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
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [hackathonId]);

  if (loading) return <BrowseShell><LoadingState variant="page" /></BrowseShell>;

  // ── Org-private leaderboard gates ────────────────────────────────
  if (hackathon?.institutionId && hackathon.accessMode !== 'PUBLIC') {
    const isOrgMember = user?.institution?.id === hackathon.institutionId;
    if (!isOrgMember) {
      return (
        <BrowseShell>
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10">
              <Lock className="size-6 text-amber-500" />
            </div>
            <h1 className="text-display text-2xl text-foreground">Private leaderboard</h1>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              This leaderboard is private to{' '}
              <span className="font-semibold text-foreground">{hackathon.institutionName ?? 'the organizing institution'}</span>.
            </p>
          </div>
        </BrowseShell>
      );
    }
    if (!hackathon.isResultsPublished) {
      return (
        <BrowseShell>
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="mb-5 flex size-14 items-center justify-center rounded-full border border-border bg-muted/30">
              <Clock className="size-6 text-muted-foreground" />
            </div>
            <h1 className="text-display text-2xl text-foreground">Results coming soon</h1>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              The organizer hasn&apos;t published the results yet. Check back later.
            </p>
          </div>
        </BrowseShell>
      );
    }
  }

  const isActive   = hackathon?.status === 'ACTIVE';
  const isJudging  = hackathon?.status === 'JUDGING';
  const isComplete = hackathon?.status === 'COMPLETED';
  const live = isActive || isJudging;
  const liveLabel = isActive ? 'LIVE · scoring in real time' : isJudging ? 'JUDGING · scores updating' : isComplete ? 'FINAL RESULTS' : 'LEADERBOARD';

  return (
    <BrowseShell wide>
      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 px-4 pt-2 pb-10 sm:px-6 lg:px-8 mb-8">
        <div className="absolute inset-0 mesh-hero opacity-80 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

        <div className="relative mx-auto max-w-7xl">
          {hackathon && (
            <Link
              href={`/hackathon/${hackathonId}`}
              className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="size-3.5" /> Back to event
            </Link>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-2 mb-4">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase',
                live ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : isComplete ? 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300'
                  : 'border-border bg-muted text-muted-foreground',
              )}
            >
              {live && <span className="size-1.5 rounded-full bg-emerald-500 pulse-live" />}
              {liveLabel}
            </span>
            {hackathon?.title && (
              <span className="inline-block text-xs font-medium text-muted-foreground">{hackathon.title}</span>
            )}
          </div>

          <h1 className="text-display text-5xl sm:text-6xl text-foreground leading-[1.05]">
            The <span className="text-gradient-electric">Leaderboard</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
            {entries.length === 0
              ? 'No scores yet. Once judging starts, every submission moves the board.'
              : `${entries.length} ${entries.length === 1 ? 'team' : 'teams'} ranked. Every flag, every score, every place — live.`}
          </p>
        </div>
      </section>

      {/* ── Winners callout (if published) ───────────────────────── */}
      {hackathon?.winners && hackathon.winners.length > 0 && (
        <div className="mx-auto mb-10 max-w-5xl rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Trophy className="size-4 text-amber-500" />
            <h2 className="text-[10px] font-bold tracking-[0.18em] uppercase text-amber-700 dark:text-amber-300">Champions</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[...hackathon.winners].sort((a, b) => a.rank - b.rank).map((w) => {
              const medal = w.rank === 1 ? 'text-amber-500' : w.rank === 2 ? 'text-zinc-400' : 'text-amber-700';
              return (
                <div key={w.rank} className="rounded-lg border border-border bg-card p-4 tilt-hover">
                  <div className="flex items-center gap-1.5">
                    <Trophy className={cn('size-4', medal)} />
                    <span className={cn('text-[10px] font-bold tracking-wider uppercase tabular', medal)}>{w.prizeTitle ?? `#${w.rank}`}</span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-foreground truncate">{w.projectTitle}</p>
                  <p className="text-xs text-muted-foreground truncate">{w.teamName}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Empty / Podium + Table ───────────────────────────────── */}
      {entries.length === 0 ? (
        <EmptyState
          icon={Trophy}
          title="No results yet"
          description="Scores haven't been finalized yet. Check back after judging is complete."
        />
      ) : (
        <div className="mx-auto max-w-5xl">
          {entries.length >= 3 && <Podium entries={entries.slice(0, 3)} />}

          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-card">
            <div className="grid grid-cols-[auto_1fr_auto_auto] gap-4 border-b border-border bg-muted/60 px-5 py-2.5 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">
              <span className="w-10">Rank</span>
              <span>Project</span>
              <span className="text-right">Score</span>
              <span className="w-6" />
            </div>
            <div className="divide-y divide-border">
              {entries.map((entry, i) => {
                const rank = entry.rank ?? i + 1;
                const isExpanded = expandedId === entry.submission.id;
                const medalColor = rank === 1 ? 'text-amber-500' : rank === 2 ? 'text-zinc-400' : rank === 3 ? 'text-amber-700' : 'text-muted-foreground';
                const rowAccent = rank === 1 ? 'bg-amber-500/[0.03]' : '';
                return (
                  <div
                    key={entry.submission.id}
                    className={cn('count-rise', rowAccent)}
                    style={{ animationDelay: `${Math.min(i, 12) * 30}ms` }}
                  >
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : entry.submission.id)}
                      className="w-full grid grid-cols-[auto_1fr_auto_auto] gap-4 px-5 py-3.5 hover:bg-muted/50 transition-colors text-left items-center"
                    >
                      <span className={cn('w-10 text-display tabular text-xl', medalColor)}>#{rank}</span>
                      <div className="min-w-0">
                        <Link
                          href={`/submission/${entry.submission.id}`}
                          className="text-sm font-bold text-foreground hover:text-primary transition-colors truncate block"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {entry.submission.projectTitle}
                        </Link>
                        {entry.submission.team && (
                          <p className="text-xs text-muted-foreground truncate mt-0.5">{entry.submission.team.name}</p>
                        )}
                      </div>
                      <span className="text-display tabular text-lg text-foreground">
                        {entry.totalScore.toFixed(1)}
                        <span className="ml-1 text-xs text-muted-foreground font-normal">/50</span>
                      </span>
                      {isExpanded
                        ? <ChevronUp className="size-4 text-muted-foreground" />
                        : <ChevronDown className="size-4 text-muted-foreground" />}
                    </button>
                    {isExpanded && (entry.criterionAverages || (entry.scores && entry.scores.length > 0)) && (
                      <div className="px-5 pb-4">
                        <ScoreBreakdown entry={entry} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            {live && (
              <div className="border-t border-border bg-muted/40 px-5 py-2 text-center">
                <span className="inline-flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground">
                  <span className="size-1.5 rounded-full bg-emerald-500 pulse-live" />
                  scoring in real time · {entries.length} teams competing
                </span>
              </div>
            )}
          </div>
        </div>
      )}
    </BrowseShell>
  );
}
