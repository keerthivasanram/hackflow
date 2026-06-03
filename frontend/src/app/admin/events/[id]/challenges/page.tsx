'use client';

import { useEffect, useMemo, useState, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Library, Search, RefreshCcw, Send, Trash2, Loader2, Sparkles,
  CheckCircle, X, AlertTriangle, Tag, Flag, Layers,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { CountUp } from '@/components/common/Counters';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import {
  listDomains, suggestChallenges, listAssignments, assignBankChallenge, unassignBankChallenge,
  type QBDomain, type QBChallenge, type QBAssignment, type QBDifficulty,
} from '@/lib/services/question-bank.service';
import { getHackathon } from '@/lib/services/hackathon.service';
import type { Hackathon } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

const DIFFICULTY_CLS: Record<string, string> = {
  EASY:   'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  MEDIUM: 'border-amber-500/40   bg-amber-500/10   text-amber-700   dark:text-amber-300',
  HARD:   'border-red-500/40     bg-red-500/10     text-red-700     dark:text-red-300',
  INSANE: 'border-violet-500/40  bg-violet-500/10  text-violet-700  dark:text-violet-300',
};

export default function EventChallengesPage({ params }: Props) {
  const { id } = use(params);
  const { user } = useAuthStore();

  const [event, setEvent] = useState<Hackathon | null>(null);
  const [domains, setDomains] = useState<QBDomain[]>([]);
  const [assignments, setAssignments] = useState<QBAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [picking, setPicking] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const [ev, d, a] = await Promise.all([
        getHackathon(id).catch(() => null),
        listDomains().catch(() => []),
        listAssignments(id).catch(() => []),
      ]);
      setEvent(ev);
      setDomains(d);
      setAssignments(a);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [id]);

  if (loading && !event) return <AppShell><LoadingState variant="page" /></AppShell>;
  if (!event) {
    return (
      <AppShell>
        <EmptyState icon={AlertTriangle} title="Event not found" description="This event no longer exists." />
      </AppShell>
    );
  }

  const totalPoints = assignments.reduce((sum, a) => sum + (a.pointsOverride ?? 0), 0);

  return (
    <AppShell>
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 mb-5">
        <div className="absolute inset-0 mesh-hero opacity-60 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative">
          <Link href="/admin/events" className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="size-3.5" /> Back to events
          </Link>
          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
                <Library className="size-3" /> Event Challenges
              </span>
              <h1 className="mt-3 text-display text-3xl sm:text-4xl text-foreground leading-[1.05]">
                {event.title}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Pull challenges from the platform bank. The bank rotates flags + tracks freshness; you just pick.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:max-w-xl">
              <StatTile icon={Tag} label="Assigned" value={assignments.length} />
              <StatTile icon={Flag} label="Total points" value={totalPoints} />
              <StatTile icon={Layers} label="Domains used" value={new Set(assignments.map((a) => a.bankChallengeCategory)).size} />
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">
          Assignments · {assignments.length}
        </p>
        <button
          onClick={() => setPicking(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold"
        >
          <Sparkles className="size-4" /> Pick from bank
        </button>
      </div>

      {assignments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/40 p-10 text-center">
          <Library className="mx-auto size-10 text-muted-foreground" />
          <p className="mt-3 text-display text-lg text-foreground">No challenges assigned yet</p>
          <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
            Pick challenges from the central bank. Each assignment gets a fresh, rotated flag — safe to ship to many events.
          </p>
          <button
            onClick={() => setPicking(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold"
          >
            <Sparkles className="size-4" /> Pick first challenge
          </button>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {assignments.map((a) => (
            <AssignmentCard
              key={a.id}
              assignment={a}
              onRemove={async () => {
                if (!confirm(`Remove "${a.bankChallengeTitle}" from this event? Solved flags are NOT affected.`)) return;
                await unassignBankChallenge(a.id);
                await refresh();
              }}
            />
          ))}
        </div>
      )}

      {picking && (
        <BankPickerModal
          eventId={id}
          organizationId={event.institutionId}
          domains={domains}
          existingBankIds={new Set(assignments.map((a) => a.bankChallengeId))}
          onClose={() => setPicking(false)}
          onAssigned={async () => { setPicking(false); await refresh(); }}
        />
      )}
    </AppShell>
  );
}

// ── Sub-components ─────────────────────────────────────────────────
function StatTile({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card/70 backdrop-blur p-3">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="size-3.5 text-primary" />
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">{label}</p>
      </div>
      <p className="text-display tabular text-2xl text-foreground">
        <CountUp to={value} />
      </p>
    </div>
  );
}

function AssignmentCard({ assignment, onRemove }: { assignment: QBAssignment; onRemove: () => void | Promise<void> }) {
  const diffCls = DIFFICULTY_CLS[assignment.bankChallengeDifficulty ?? 'MEDIUM'] ?? '';
  return (
    <div className="rounded-xl border border-border bg-card p-4 tilt-hover flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {assignment.bankChallengeCategory && (
            <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-primary">
              {assignment.bankChallengeCategory}
            </span>
          )}
          {assignment.bankChallengeDifficulty && (
            <span className={cn('inline-block rounded-md border px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase', diffCls)}>
              {assignment.bankChallengeDifficulty}
            </span>
          )}
        </div>
        <span className="text-display tabular text-sm text-primary">
          {assignment.pointsOverride ?? 0}
          <span className="text-[10px] font-normal text-muted-foreground ml-1">pts</span>
        </span>
      </div>
      <h3 className="text-display text-base text-foreground leading-tight line-clamp-2 mb-2">
        {assignment.bankChallengeTitle}
      </h3>
      <p className="text-[11px] font-mono text-muted-foreground mb-3 flex-1">
        Assigned {assignment.createdAt ? new Date(assignment.createdAt).toLocaleDateString() : ''} by {assignment.assignedByName ?? 'system'}
      </p>
      <div className="pt-3 border-t border-border flex items-center justify-end">
        <button
          onClick={onRemove}
          className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/5 px-2 py-1.5 text-[11px] font-bold tracking-wider uppercase text-red-600 hover:bg-red-500/10 transition-colors"
        >
          <Trash2 className="size-3" /> Remove
        </button>
      </div>
    </div>
  );
}

// ── Picker modal ──────────────────────────────────────────────────
function BankPickerModal({ eventId, organizationId, domains, existingBankIds, onClose, onAssigned }: {
  eventId: string;
  organizationId?: string;
  domains: QBDomain[];
  existingBankIds: Set<string>;
  onClose: () => void;
  onAssigned: () => void;
}) {
  const [suggestions, setSuggestions] = useState<QBChallenge[]>([]);
  const [domainFilter, setDomainFilter] = useState<string>('');
  const [diffFilter, setDiffFilter] = useState<QBDifficulty | ''>('');
  const [searchQ, setSearchQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const [reveal, setReveal] = useState<{ title: string; flag: string; points: number } | null>(null);

  async function fetchSuggestions() {
    setLoading(true);
    try {
      const data = await suggestChallenges({
        organizationId,
        domainId: domainFilter || undefined,
        difficulty: diffFilter || undefined,
        count: 30,
        exclude: Array.from(existingBankIds),
      });
      setSuggestions(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { fetchSuggestions(); /* eslint-disable-next-line */ }, [domainFilter, diffFilter]);

  const filtered = useMemo(() => {
    if (!searchQ.trim()) return suggestions;
    const q = searchQ.trim().toLowerCase();
    return suggestions.filter((c) =>
      c.title.toLowerCase().includes(q) || c.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [suggestions, searchQ]);

  async function handleAssign(c: QBChallenge) {
    setAssigningId(c.id);
    try {
      const r = await assignBankChallenge({
        bankChallengeId: c.id,
        hackathonId: eventId,
        organizationId,
      });
      setReveal({ title: c.title, flag: r.flagAssigned, points: r.points });
    } finally {
      setAssigningId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div>
            <h2 className="text-display text-lg text-foreground">Pick from question bank</h2>
            <p className="text-xs text-muted-foreground">Fresh, anti-reuse-filtered for your org.</p>
          </div>
          <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>

        {reveal ? (
          <div className="flex-1 overflow-y-auto p-6">
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5 mb-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex size-10 items-center justify-center rounded-full gradient-electric text-white flex-shrink-0">
                  <CheckCircle className="size-5" />
                </div>
                <div>
                  <p className="text-display text-base text-foreground">Assigned: {reveal.title}</p>
                  <p className="text-xs text-muted-foreground">A unique flag was generated for this event. The bank entry is reuse-locked for your org for 90 days.</p>
                </div>
              </div>
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1.5">Rotated flag (shown once — copy now)</p>
              <code className="block rounded-lg border border-border bg-background px-3 py-2 font-mono text-sm break-all">{reveal.flag}</code>
              <p className="mt-3 text-xs text-muted-foreground tabular">Points: {reveal.points}</p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button onClick={() => { setReveal(null); fetchSuggestions(); }} className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium hover:bg-muted">Pick another</button>
              <button onClick={onAssigned} className="rounded-lg btn-electric px-4 py-2 text-sm font-bold">Done</button>
            </div>
          </div>
        ) : (
          <>
            <div className="border-b border-border bg-card/60 px-5 py-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search suggestions…"
                  className="w-full rounded-lg border border-border bg-input pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                />
              </div>
              <select value={domainFilter} onChange={(e) => setDomainFilter(e.target.value)} className="rounded-lg border border-border bg-input px-3 py-2 text-sm focus:outline-none focus:border-primary">
                <option value="">All domains</option>
                {domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              <select value={diffFilter} onChange={(e) => setDiffFilter(e.target.value as QBDifficulty | '')} className="rounded-lg border border-border bg-input px-3 py-2 text-sm focus:outline-none focus:border-primary">
                <option value="">Any difficulty</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
                <option value="INSANE">Insane</option>
              </select>
              <button onClick={fetchSuggestions} className="rounded-lg border border-border bg-card p-2 hover:bg-muted transition-colors" aria-label="Refresh">
                <RefreshCcw className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {loading ? (
                <LoadingState variant="grid" count={6} />
              ) : filtered.length === 0 ? (
                <EmptyState
                  icon={Library}
                  title="No fresh suggestions"
                  description="Try widening filters. The bank may have nothing fresh in this slice for your org right now."
                />
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {filtered.map((c) => (
                    <SuggestionCard
                      key={c.id}
                      challenge={c}
                      domain={domains.find((d) => d.id === c.domainId)}
                      assigning={assigningId === c.id}
                      onAssign={() => handleAssign(c)}
                    />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function SuggestionCard({ challenge, domain, assigning, onAssign }: {
  challenge: QBChallenge;
  domain?: QBDomain;
  assigning: boolean;
  onAssign: () => void;
}) {
  const fresh = challenge.freshnessScore;
  const freshClass = fresh >= 70 ? 'text-emerald-600 dark:text-emerald-400' : fresh >= 40 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400';
  const diffCls = DIFFICULTY_CLS[challenge.difficulty] ?? '';
  return (
    <div className="rounded-xl border border-border bg-card p-4 flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {domain && (
            <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-primary">
              {domain.key}
            </span>
          )}
          <span className={cn('inline-block rounded-md border px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase', diffCls)}>
            {challenge.difficulty}
          </span>
        </div>
        <span className={cn('text-display tabular text-sm', freshClass)}>{fresh}%</span>
      </div>
      <h4 className="text-display text-base text-foreground leading-tight line-clamp-2 mb-1">{challenge.title}</h4>
      <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-1">{challenge.description}</p>
      <div className="flex items-center justify-between pt-3 border-t border-border">
        <span className="text-[11px] font-mono text-muted-foreground tabular">{challenge.basePoints} pts</span>
        <button
          onClick={onAssign}
          disabled={assigning}
          className="inline-flex items-center gap-1.5 rounded-md btn-electric px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase disabled:opacity-60"
        >
          {assigning ? <Loader2 className="size-3 animate-spin" /> : <Send className="size-3" />}
          {assigning ? 'Assigning…' : 'Assign'}
        </button>
      </div>
    </div>
  );
}
