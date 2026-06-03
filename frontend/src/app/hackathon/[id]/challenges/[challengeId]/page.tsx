'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  Flag, ArrowLeft, Eye, Loader2, CheckCircle, XCircle, Download,
  Lightbulb, Shield, Sparkles, AlertTriangle,
} from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
import { LoadingState } from '@/components/common/LoadingState';
import { CountUp } from '@/components/common/Counters';
import { getChallenge, submitFlag, revealHint } from '@/lib/services/challenge.service';
import { cn } from '@/lib/utils';
import type { Challenge, FlagSubmissionResult } from '@/lib/types';

interface Props { params: Promise<{ id: string; challengeId: string }> }

const DIFFICULTY_CLS: Record<string, string> = {
  EASY:   'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  MEDIUM: 'border-amber-500/40   bg-amber-500/10   text-amber-700   dark:text-amber-300',
  HARD:   'border-red-500/40     bg-red-500/10     text-red-700     dark:text-red-300',
  INSANE: 'border-violet-500/40  bg-violet-500/10  text-violet-700  dark:text-violet-300',
};

export default function ChallengeDetailPage({ params }: Props) {
  const { id, challengeId } = use(params);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);
  const [flagInput, setFlagInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<FlagSubmissionResult | null>(null);
  const [revealedHints, setRevealedHints] = useState<Set<string>>(new Set());

  useEffect(() => {
    async function load() {
      try {
        const c = await getChallenge(challengeId);
        setChallenge(c);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [challengeId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!flagInput.trim()) return;
    setSubmitting(true);
    setResult(null);
    try {
      const r = await submitFlag(challengeId, flagInput.trim());
      setResult(r);
      if (r.isCorrect && challenge) {
        setChallenge({ ...challenge, solvedByMyTeam: true });
        setFlagInput('');
      }
    } catch (err) {
      // Rate-limit (429), event-closed (409), no-team (403), etc — surface message.
      const msg = err instanceof Error ? err.message : 'Submission failed.';
      setResult({ isCorrect: false, message: msg });
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRevealHint(hintId: string) {
    if (revealedHints.has(hintId)) return;
    if (!confirm('Revealing this hint will deduct points from your final score. Continue?')) return;
    await revealHint(hintId);
    setRevealedHints((s) => new Set(s).add(hintId));
  }

  if (loading) return <BrowseShell><LoadingState variant="page" /></BrowseShell>;
  if (!challenge) return null;

  const points = challenge.currentPoints ?? challenge.basePoints;
  const solved = !!challenge.solvedByMyTeam;

  return (
    <BrowseShell wide>
      {/* ── Hero card ──────────────────────────────────────────────── */}
      <section className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 px-4 pt-2 pb-8 sm:px-6 lg:px-8 mb-6">
        <div className="absolute inset-0 mesh-hero opacity-75 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

        <div className="relative mx-auto max-w-6xl">
          <Link href={`/hackathon/${id}/challenges`} className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="size-3.5" /> Back to challenges
          </Link>

          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1 min-w-0">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
                  {challenge.category.replace('_', ' ')}
                </span>
                <span className={cn('inline-block rounded-md border px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase', DIFFICULTY_CLS[challenge.difficulty] ?? '')}>
                  {challenge.difficulty}
                </span>
                {solved && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
                    <CheckCircle className="size-3" /> Captured
                  </span>
                )}
              </div>
              <h1 className="text-display text-3xl sm:text-4xl md:text-5xl text-foreground leading-[1.05]">
                {challenge.title}
              </h1>
              <p className="mt-2 text-xs font-mono text-muted-foreground">
                by {challenge.author?.name ?? 'Organizer'} · {challenge.solveCount ?? 0} solves
              </p>
            </div>

            {/* Points card */}
            <div className={cn(
              'rounded-xl p-5 lg:min-w-[200px] text-center',
              solved
                ? 'border border-primary/40 bg-card glow-electric'
                : 'gradient-electric text-white shadow-card',
            )}>
              <p className={cn('text-display tabular text-5xl leading-none', solved ? 'text-gradient-electric' : 'text-white')}>
                <CountUp to={points} />
              </p>
              <p className={cn('mt-2 text-[10px] font-bold tracking-[0.18em] uppercase', solved ? 'text-muted-foreground' : 'text-white/80')}>
                Points {solved ? 'earned' : 'on offer'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">

        {/* ── Main column ─────────────────────────────────────────── */}
        <div className="space-y-5">
          {/* Brief / description */}
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-3">// Brief</p>
            <p className="text-sm sm:text-base text-foreground leading-relaxed whitespace-pre-line">
              {challenge.description}
            </p>

            {challenge.attachmentUrls.length > 0 && (
              <div className="mt-5 pt-5 border-t border-border">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-2">Attachments</p>
                <div className="space-y-1.5">
                  {challenge.attachmentUrls.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-sm font-mono text-primary hover:underline"
                    >
                      <Download className="size-3.5" /> {url.split('/').pop()}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Flag submission */}
          {solved ? (
            <div className="rounded-xl border border-primary/40 bg-card p-6 flex items-center gap-4 glow-electric">
              <div className="flex size-12 flex-shrink-0 items-center justify-center rounded-full gradient-electric text-white">
                <Sparkles className="size-6" />
              </div>
              <div className="flex-1">
                <p className="text-display text-xl text-foreground">Flag captured</p>
                <p className="text-xs text-muted-foreground mt-0.5">Your team owns this challenge. Onto the next one.</p>
              </div>
              <Link
                href={`/hackathon/${id}/challenges`}
                className="rounded-lg btn-secondary px-4 py-2 text-xs font-bold tracking-wider uppercase"
              >
                Next →
              </Link>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-6">
              <h3 className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-3 flex items-center gap-2">
                <Flag className="size-3.5 text-primary" /> Submit flag
              </h3>
              <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={flagInput}
                  onChange={(e) => setFlagInput(e.target.value)}
                  placeholder={challenge.flagFormat || 'HACKFLOW{your_flag_here}'}
                  className="flex-1 rounded-lg border border-border bg-input px-4 py-3 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                />
                <button
                  type="submit"
                  disabled={submitting || !flagInput.trim()}
                  className="rounded-lg btn-electric px-6 py-3 text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-50 active:scale-[0.98]"
                >
                  {submitting ? <Loader2 className="size-4 animate-spin" /> : <Shield className="size-4" />}
                  Submit
                </button>
              </form>

              {result && (
                <div className={cn(
                  'mt-3 flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm',
                  result.isCorrect
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-red-500/30      bg-red-500/10      text-red-700      dark:text-red-300',
                )}>
                  {result.isCorrect
                    ? <CheckCircle className="size-4 mt-0.5 flex-shrink-0" />
                    : <XCircle     className="size-4 mt-0.5 flex-shrink-0" />}
                  <div>
                    <p className="font-bold">{result.message}</p>
                    {result.pointsAwarded && (
                      <p className="text-xs mt-1 tabular">+{result.pointsAwarded} points awarded</p>
                    )}
                  </div>
                </div>
              )}

              <p className="mt-3 text-[11px] font-mono text-muted-foreground">
                Rate limit: 5 attempts/min · wrong flags are logged for anti-cheat review.
              </p>
            </div>
          )}
        </div>

        {/* ── Side rail ───────────────────────────────────────────── */}
        <aside className="space-y-3">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex items-center gap-2 border-b border-border px-4 py-3">
              <Lightbulb className="size-4 text-amber-500" />
              <h3 className="text-[10px] font-bold tracking-[0.18em] uppercase text-foreground">Hints</h3>
            </div>
            {!challenge.hints || challenge.hints.length === 0 ? (
              <p className="px-4 py-5 text-center text-xs text-muted-foreground">No hints available.</p>
            ) : (
              <div className="divide-y divide-border">
                {challenge.hints.map((hint) => {
                  const revealed = revealedHints.has(hint.id);
                  return (
                    <div key={hint.id} className="px-4 py-3">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-foreground tabular">Hint #{hint.order}</p>
                        <span className="text-[10px] font-bold tabular text-amber-600 dark:text-amber-400">−{hint.pointCost} pts</span>
                      </div>
                      {revealed ? (
                        <p className="text-xs text-foreground leading-relaxed">{hint.text}</p>
                      ) : (
                        <button
                          onClick={() => handleRevealHint(hint.id)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-1.5 text-[11px] font-bold tracking-wider uppercase text-muted-foreground hover:border-amber-500/50 hover:text-amber-600 dark:hover:text-amber-400 transition-colors"
                        >
                          <Eye className="size-3" /> Reveal
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-amber-700 dark:text-amber-400 mb-1">
              <AlertTriangle className="size-3" /> Anti-cheat
            </p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Sharing flags or solutions between teams = disqualification. All submissions are logged with IP and timestamp.
            </p>
          </div>
        </aside>
      </div>
    </BrowseShell>
  );
}
