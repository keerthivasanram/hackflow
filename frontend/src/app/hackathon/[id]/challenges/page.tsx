'use client';

import { useState, useEffect, use, useMemo } from 'react';
import Link from 'next/link';
import {
  Shield, Lock, Check, Trophy, Globe, Key, Cpu, FileSearch, Eye,
  Smartphone, Cloud, Server, HelpCircle, ArrowLeft,
} from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { CountUp } from '@/components/common/Counters';
import { getChallenges, getCtfLeaderboard } from '@/lib/services/challenge.service';
import { cn } from '@/lib/utils';
import type { Challenge, ChallengeCategory, ChallengeDifficulty } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

// Fixed-palette light chips for category coding — readable in both themes.
const CATEGORY_META: Record<ChallengeCategory, { label: string; icon: React.ElementType; color: string }> = {
  WEB:         { label: 'Web',       icon: Globe,       color: 'bg-blue-50    text-blue-600    border-blue-200    dark:bg-blue-500/15    dark:text-blue-300    dark:border-blue-500/30' },
  CRYPTO:      { label: 'Crypto',    icon: Key,         color: 'bg-purple-50  text-purple-600  border-purple-200  dark:bg-purple-500/15  dark:text-purple-300  dark:border-purple-500/30' },
  REVERSE_ENG: { label: 'Reverse',   icon: Cpu,         color: 'bg-orange-50  text-orange-600  border-orange-200  dark:bg-orange-500/15  dark:text-orange-300  dark:border-orange-500/30' },
  PWN:         { label: 'PWN',       icon: Shield,      color: 'bg-red-50     text-red-600     border-red-200     dark:bg-red-500/15     dark:text-red-300     dark:border-red-500/30' },
  FORENSICS:   { label: 'Forensics', icon: FileSearch,  color: 'bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30' },
  OSINT:       { label: 'OSINT',     icon: Eye,         color: 'bg-amber-50   text-amber-600   border-amber-200   dark:bg-amber-500/15   dark:text-amber-300   dark:border-amber-500/30' },
  MOBILE:      { label: 'Mobile',    icon: Smartphone,  color: 'bg-pink-50    text-pink-600    border-pink-200    dark:bg-pink-500/15    dark:text-pink-300    dark:border-pink-500/30' },
  CLOUD:       { label: 'Cloud',     icon: Cloud,       color: 'bg-sky-50     text-sky-600     border-sky-200     dark:bg-sky-500/15     dark:text-sky-300     dark:border-sky-500/30' },
  HARDWARE:    { label: 'Hardware',  icon: Server,      color: 'bg-slate-50   text-slate-700   border-slate-200   dark:bg-slate-500/15   dark:text-slate-300   dark:border-slate-500/30' },
  MISC:        { label: 'Misc',      icon: HelpCircle,  color: 'bg-gray-50    text-gray-600    border-gray-200    dark:bg-gray-500/15    dark:text-gray-300    dark:border-gray-500/30' },
};

const DIFFICULTY_META: Record<ChallengeDifficulty, { label: string; color: string }> = {
  EASY:   { label: 'EASY',   color: 'text-emerald-600 dark:text-emerald-400' },
  MEDIUM: { label: 'MEDIUM', color: 'text-amber-600   dark:text-amber-400' },
  HARD:   { label: 'HARD',   color: 'text-red-600     dark:text-red-400' },
  INSANE: { label: 'INSANE', color: 'text-violet-600  dark:text-violet-400' },
};

export default function ChallengesPage({ params }: Props) {
  const { id } = use(params);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [leaderboard, setLeaderboard] = useState<{ teamId: string; teamName: string; totalPoints: number; solveCount: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<ChallengeCategory | 'ALL'>('ALL');

  useEffect(() => {
    async function load() {
      try {
        const [ch, lb] = await Promise.all([getChallenges(id), getCtfLeaderboard(id)]);
        setChallenges(ch);
        setLeaderboard(lb);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const filtered = useMemo(() => {
    if (categoryFilter === 'ALL') return challenges;
    return challenges.filter((c) => c.category === categoryFilter);
  }, [challenges, categoryFilter]);

  const totalReleased = challenges.filter((c) => c.isReleased).length;
  const totalSolvedByMe = challenges.filter((c) => c.solvedByMyTeam).length;
  const myTeamPoints = challenges
    .filter((c) => c.solvedByMyTeam)
    .reduce((s, c) => s + (c.currentPoints ?? c.basePoints), 0);

  if (loading) return <BrowseShell><LoadingState variant="page" /></BrowseShell>;

  return (
    <BrowseShell wide>
      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 px-4 pt-2 pb-8 sm:px-6 lg:px-8 mb-6">
        <div className="absolute inset-0 mesh-hero opacity-80 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

        <div className="relative mx-auto max-w-7xl">
          <Link
            href={`/hackathon/${id}`}
            className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="size-3.5" /> Back to event
          </Link>

          <div className="mt-5 flex flex-wrap items-center gap-2 mb-4">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-emerald-700 dark:text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-500 pulse-live" /> LIVE · capture flags
            </span>
            <span className="inline-block rounded-md border border-border bg-card/70 backdrop-blur px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-foreground">
              CTF arena
            </span>
          </div>

          <h1 className="text-display text-4xl sm:text-5xl md:text-6xl text-foreground leading-[1.05]">
            <span className="text-gradient-electric">Challenges</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
            Crack the puzzle, submit the flag, claim the points. First-blood bonuses, point decay, anti-share built in.
          </p>

          {/* Stat strip */}
          <div className="mt-7 grid grid-cols-3 gap-3 max-w-2xl">
            <div className="rounded-xl border border-border bg-card/70 backdrop-blur p-4 count-rise">
              <p className="text-display tabular text-3xl text-foreground leading-none">
                <CountUp to={totalReleased} />
                <span className="text-sm text-muted-foreground font-normal ml-1.5">/ {challenges.length}</span>
              </p>
              <p className="mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Released</p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] p-4 count-rise" style={{ animationDelay: '60ms' }}>
              <p className="text-display tabular text-3xl text-emerald-600 dark:text-emerald-400 leading-none">
                <CountUp to={totalSolvedByMe} />
              </p>
              <p className="mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Your solves</p>
            </div>
            <div className="relative overflow-hidden rounded-xl gradient-electric p-4 count-rise" style={{ animationDelay: '120ms' }}>
              <p className="text-display tabular text-3xl text-white leading-none">
                <CountUp to={myTeamPoints} />
              </p>
              <p className="mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-white/80">Team points</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Body ─────────────────────────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">

        {/* Challenges grid */}
        <div>
          {/* Category filter pills */}
          <div className="mb-5 flex flex-wrap gap-1.5">
            <button
              onClick={() => setCategoryFilter('ALL')}
              className={cn(
                'rounded-md border px-2.5 py-1.5 text-[11px] font-bold tracking-wider uppercase transition-colors',
                categoryFilter === 'ALL'
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:bg-muted',
              )}
            >
              All · {challenges.length}
            </button>
            {(Object.keys(CATEGORY_META) as ChallengeCategory[]).map((cat) => {
              const count = challenges.filter((c) => c.category === cat).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    'rounded-md border px-2.5 py-1.5 text-[11px] font-bold tracking-wider uppercase transition-colors',
                    categoryFilter === cat
                      ? 'border-primary/40 bg-primary/10 text-primary'
                      : 'border-border bg-card text-muted-foreground hover:bg-muted',
                  )}
                >
                  {CATEGORY_META[cat].label} · {count}
                </button>
              );
            })}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={Shield}
              title="No challenges yet"
              description="Challenges will appear here once the event starts."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((ch, i) => {
                const meta = CATEGORY_META[ch.category];
                const diff = DIFFICULTY_META[ch.difficulty];
                const Icon = meta.icon;
                const locked = !ch.isReleased;
                const solved = ch.solvedByMyTeam;

                return (
                  <Link
                    key={ch.id}
                    href={locked ? '#' : `/hackathon/${id}/challenges/${ch.id}`}
                    className={cn(
                      'group relative overflow-hidden rounded-xl border bg-card p-4 count-rise transition-all',
                      locked
                        ? 'border-border opacity-50 cursor-not-allowed'
                        : solved
                          ? 'border-primary/40 shadow-card glow-electric tilt-hover'
                          : 'border-border tilt-hover',
                    )}
                    style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
                  >
                    {solved && (
                      <span className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/[0.06] via-violet-500/[0.04] to-transparent" />
                    )}
                    <div className="relative">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className={cn('flex size-10 items-center justify-center rounded-lg border', meta.color)}>
                          <Icon className="size-4" />
                        </div>
                        {solved ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-primary">
                            <Check className="size-3" /> Solved
                          </span>
                        ) : locked ? (
                          <span className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase text-muted-foreground">
                            <Lock className="size-3" /> Locked
                          </span>
                        ) : null}
                      </div>

                      <h3 className="text-display text-base text-foreground group-hover:text-primary transition-colors leading-tight line-clamp-2">
                        {ch.title}
                      </h3>

                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className={cn('text-[10px] font-bold tracking-[0.16em] uppercase tabular', diff.color)}>
                          {diff.label}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-muted-foreground tabular">
                          <span className="text-display text-foreground text-base">{ch.currentPoints ?? ch.basePoints}</span>
                          <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground">pts</span>
                          <span className="text-muted-foreground/40">·</span>
                          <span>{ch.solveCount ?? 0} solves</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Live standings rail */}
        <aside className="lg:sticky lg:top-4 self-start">
          <div className="rounded-xl border border-border bg-card overflow-hidden shadow-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <div className="flex items-center gap-2">
                <Trophy className="size-4 text-amber-500" />
                <h3 className="text-[11px] font-bold tracking-[0.18em] uppercase text-foreground">Live standings</h3>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-300">
                <span className="size-1 rounded-full bg-emerald-500 pulse-live" /> Live
              </span>
            </div>
            {leaderboard.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">No solves yet — be the first.</p>
            ) : (
              <ol className="divide-y divide-border">
                {leaderboard.slice(0, 10).map((entry, i) => {
                  const medal = i === 0 ? 'text-amber-500' : i === 1 ? 'text-zinc-400' : i === 2 ? 'text-amber-700' : 'text-muted-foreground';
                  return (
                    <li key={entry.teamId} className="flex items-center gap-3 px-4 py-2.5">
                      <span className={cn('w-7 text-display tabular text-sm', medal)}>#{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">{entry.teamName}</p>
                        <p className="text-[10px] text-muted-foreground tabular">{entry.solveCount} solves</p>
                      </div>
                      <span className="text-display tabular text-sm text-primary">{entry.totalPoints}</span>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </aside>
      </div>
    </BrowseShell>
  );
}
