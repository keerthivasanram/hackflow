'use client';

import { useState, useEffect, use, useMemo } from 'react';
import Link from 'next/link';
import { Shield, Lock, Check, Trophy, Globe, Key, Cpu, FileSearch, Eye, Smartphone, Cloud, Server, HelpCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { getChallenges, getCtfLeaderboard } from '@/lib/services/challenge.service';
import { cn } from '@/lib/utils';
import type { Challenge, ChallengeCategory, ChallengeDifficulty } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

const CATEGORY_META: Record<ChallengeCategory, { label: string; icon: React.ElementType; color: string }> = {
  WEB: { label: 'Web', icon: Globe, color: 'bg-blue-50 text-blue-600 border-blue-200' },
  CRYPTO: { label: 'Crypto', icon: Key, color: 'bg-purple-50 text-purple-600 border-purple-200' },
  REVERSE_ENG: { label: 'Reverse', icon: Cpu, color: 'bg-orange-50 text-orange-600 border-orange-200' },
  PWN: { label: 'PWN', icon: Shield, color: 'bg-red-50 text-red-600 border-red-200' },
  FORENSICS: { label: 'Forensics', icon: FileSearch, color: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
  OSINT: { label: 'OSINT', icon: Eye, color: 'bg-amber-50 text-amber-600 border-amber-200' },
  MOBILE: { label: 'Mobile', icon: Smartphone, color: 'bg-pink-50 text-pink-600 border-pink-200' },
  CLOUD: { label: 'Cloud', icon: Cloud, color: 'bg-sky-50 text-sky-600 border-sky-200' },
  HARDWARE: { label: 'Hardware', icon: Server, color: 'bg-slate-50 text-slate-700 border-slate-200' },
  MISC: { label: 'Misc', icon: HelpCircle, color: 'bg-gray-50 text-gray-600 border-gray-200' },
};

const DIFFICULTY_COLOR: Record<ChallengeDifficulty, string> = {
  EASY: 'text-green-600',
  MEDIUM: 'text-amber-600',
  HARD: 'text-red-600',
  INSANE: 'text-purple-600',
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
  const myTeamPoints = challenges.filter((c) => c.solvedByMyTeam).reduce((s, c) => s + (c.currentPoints ?? c.basePoints), 0);

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;

  return (
    <AppShell>
      <PageHeader
        title="Challenges"
        description="Solve security challenges and submit flags to earn points"
        breadcrumbs={[{ label: 'Hackathons', href: '/hackathon' }, { label: 'Event', href: `/hackathon/${id}` }, { label: 'Challenges' }]}
      />

      {/* Stats bar */}
      <div className="grid gap-3 sm:grid-cols-3 mb-5">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Released</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{totalReleased}<span className="text-sm text-muted-foreground ml-1">/ {challenges.length}</span></p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Your Solves</p>
          <p className="mt-1 text-2xl font-bold text-green-600">{totalSolvedByMe}</p>
        </div>
        <div className="rounded-xl border border-border bg-gradient-to-r from-indigo-600 to-violet-600 p-4 text-white">
          <p className="text-xs text-indigo-200">Your Team Points</p>
          <p className="mt-1 text-2xl font-bold">{myTeamPoints}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
        <div>
          {/* Category filter pills */}
          <div className="mb-4 flex flex-wrap gap-2">
            <button
              onClick={() => setCategoryFilter('ALL')}
              className={cn(
                'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                categoryFilter === 'ALL' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80',
              )}
            >
              All ({challenges.length})
            </button>
            {(Object.keys(CATEGORY_META) as ChallengeCategory[]).map((cat) => {
              const count = challenges.filter((c) => c.category === cat).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat}
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    'rounded-full px-3 py-1.5 text-xs font-medium transition-colors',
                    categoryFilter === cat ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80',
                  )}
                >
                  {CATEGORY_META[cat].label} ({count})
                </button>
              );
            })}
          </div>

          {/* Challenges grid */}
          {filtered.length === 0 ? (
            <EmptyState
              icon={Shield}
              title="No challenges yet"
              description="Challenges will appear here once the event starts."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {filtered.map((ch) => {
                const meta = CATEGORY_META[ch.category];
                const Icon = meta.icon;
                return (
                  <Link
                    key={ch.id}
                    href={ch.isReleased ? `/hackathon/${id}/challenges/${ch.id}` : '#'}
                    className={cn(
                      'group rounded-xl border bg-card p-4 transition-all',
                      ch.isReleased ? 'border-border hover:border-indigo-200 hover:shadow-sm cursor-pointer' : 'border-border opacity-60 cursor-not-allowed',
                      ch.solvedByMyTeam && 'ring-2 ring-green-200 bg-green-50/30',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className={cn('flex size-9 items-center justify-center rounded-lg border', meta.color)}>
                        <Icon className="size-4" />
                      </div>
                      {ch.solvedByMyTeam ? (
                        <span className="flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700"><Check className="size-3" /> SOLVED</span>
                      ) : !ch.isReleased ? (
                        <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600"><Lock className="size-3" /> LOCKED</span>
                      ) : null}
                    </div>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">{ch.title}</h3>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className={cn('font-bold uppercase', DIFFICULTY_COLOR[ch.difficulty])}>{ch.difficulty}</span>
                      <div className="flex items-center gap-2 text-muted-foreground">
                        <span><strong className="text-foreground">{ch.currentPoints ?? ch.basePoints}</strong> pts</span>
                        <span>·</span>
                        <span>{ch.solveCount ?? 0} solves</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Side leaderboard */}
        <aside className="rounded-xl border border-border bg-card p-4 sticky top-4 self-start">
          <div className="flex items-center gap-2 mb-3">
            <Trophy className="size-4 text-amber-600" />
            <h3 className="text-sm font-bold text-foreground">Live Standings</h3>
          </div>
          <ol className="space-y-2">
            {leaderboard.slice(0, 10).map((entry, i) => (
              <li key={entry.teamId} className="flex items-center gap-3 rounded-lg px-2 py-1.5">
                <span className={cn(
                  'flex size-6 items-center justify-center rounded-full text-[11px] font-bold',
                  i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-slate-100 text-slate-700' : i === 2 ? 'bg-orange-100 text-orange-700' : 'bg-muted text-muted-foreground',
                )}>
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground truncate">{entry.teamName}</p>
                  <p className="text-[10px] text-muted-foreground">{entry.solveCount} solves</p>
                </div>
                <span className="text-xs font-bold text-primary">{entry.totalPoints}</span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </AppShell>
  );
}
