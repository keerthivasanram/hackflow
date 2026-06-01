'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Flag, ArrowLeft, Eye, EyeOff, Loader2, CheckCircle, XCircle, Download, Lightbulb, Shield } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/common/LoadingState';
import { getChallenge, submitFlag, revealHint } from '@/lib/services/challenge.service';
import { cn } from '@/lib/utils';
import type { Challenge, FlagSubmissionResult } from '@/lib/types';

interface Props { params: Promise<{ id: string; challengeId: string }> }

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

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;
  if (!challenge) return null;

  return (
    <AppShell>
      <Link href={`/hackathon/${id}/challenges`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="size-4" /> Back to Challenges
      </Link>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        {/* Main content */}
        <div className="space-y-5">
          {/* Header card */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-primary">{challenge.category.replace('_', ' ')}</span>
                  <span className={cn(
                    'rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider',
                    challenge.difficulty === 'EASY' && 'bg-green-100 text-green-700',
                    challenge.difficulty === 'MEDIUM' && 'bg-amber-100 text-amber-700',
                    challenge.difficulty === 'HARD' && 'bg-red-100 text-red-700',
                    challenge.difficulty === 'INSANE' && 'bg-purple-100 text-purple-700',
                  )}>
                    {challenge.difficulty}
                  </span>
                </div>
                <h1 className="text-2xl font-bold text-foreground">{challenge.title}</h1>
                <p className="mt-1 text-xs text-muted-foreground">By {challenge.author?.name ?? 'Organizer'} · {challenge.solveCount ?? 0} solves</p>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-primary">{challenge.currentPoints ?? challenge.basePoints}</p>
                <p className="text-xs text-muted-foreground">points</p>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-border">
              <p className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">{challenge.description}</p>
            </div>
            {challenge.attachmentUrls.length > 0 && (
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-xs font-medium text-muted-foreground mb-2">Attachments</p>
                <div className="space-y-1.5">
                  {challenge.attachmentUrls.map((url) => (
                    <a key={url} href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
                      <Download className="size-3.5" /> {url.split('/').pop()}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Flag submission */}
          {challenge.solvedByMyTeam ? (
            <div className="rounded-xl border border-green-200 bg-green-50 p-5 flex items-center gap-3">
              <CheckCircle className="size-6 text-green-600 flex-shrink-0" />
              <div>
                <p className="text-sm font-bold text-green-700">Challenge Solved!</p>
                <p className="text-xs text-green-600">Your team has already captured this flag.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
                <Flag className="size-4 text-primary" /> Submit Flag
              </h3>
              <form onSubmit={handleSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={flagInput}
                  onChange={(e) => setFlagInput(e.target.value)}
                  placeholder={challenge.flagFormat}
                  className="flex-1 rounded-lg border border-border bg-input px-3 py-2.5 text-sm font-mono text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                  autoComplete="off"
                />
                <button
                  type="submit"
                  disabled={submitting || !flagInput.trim()}
                  className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {submitting ? <Loader2 className="size-4 animate-spin" /> : <Shield className="size-4" />}
                  Submit
                </button>
              </form>

              {result && (
                <div className={cn(
                  'mt-3 flex items-start gap-2 rounded-lg p-3 text-sm',
                  result.isCorrect ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700',
                )}>
                  {result.isCorrect ? <CheckCircle className="size-4 mt-0.5 flex-shrink-0" /> : <XCircle className="size-4 mt-0.5 flex-shrink-0" />}
                  <div>
                    <p className="font-medium">{result.message}</p>
                    {result.pointsAwarded && (
                      <p className="text-xs mt-1">+{result.pointsAwarded} points awarded</p>
                    )}
                  </div>
                </div>
              )}

              <p className="mt-2 text-[11px] text-muted-foreground">Rate limit: 5 attempts per minute. Wrong flags are logged for anti-cheat review.</p>
            </div>
          )}
        </div>

        {/* Hints sidebar */}
        <aside className="space-y-3">
          <div className="rounded-xl border border-border bg-card p-4">
            <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
              <Lightbulb className="size-4 text-amber-600" /> Hints
            </h3>
            {!challenge.hints || challenge.hints.length === 0 ? (
              <p className="text-xs text-muted-foreground">No hints available for this challenge.</p>
            ) : (
              <div className="space-y-2">
                {challenge.hints.map((hint) => {
                  const revealed = revealedHints.has(hint.id);
                  return (
                    <div key={hint.id} className="rounded-lg border border-border p-3">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <p className="text-xs font-medium text-foreground">Hint #{hint.order}</p>
                        <span className="text-[10px] text-amber-600 font-bold">-{hint.pointCost} pts</span>
                      </div>
                      {revealed ? (
                        <p className="text-xs text-muted-foreground leading-relaxed">{hint.text}</p>
                      ) : (
                        <button
                          onClick={() => handleRevealHint(hint.id)}
                          className="flex w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-border py-1.5 text-xs font-medium text-muted-foreground hover:border-amber-300 hover:text-amber-700 transition-colors"
                        >
                          <Eye className="size-3" /> Reveal hint
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 mb-1">⚠ Anti-Cheat Notice</p>
            <p className="text-[11px] text-amber-800 leading-relaxed">
              Sharing flags or solutions between teams = disqualification. All flag submissions are logged with IP and timestamp.
            </p>
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
