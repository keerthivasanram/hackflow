'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Library, Plus, Search, RefreshCcw, Pencil, Trash2, Archive, Sparkles,
  Tag, Layers, Activity, BarChart3, FolderPlus, X, Loader2, AlertTriangle,
  CalendarDays, Send, CheckCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { CountUp } from '@/components/common/Counters';
import {
  getBankStats, listDomains, listSubdomains, listBankChallenges,
  createDomain, createSubdomain, createBankChallenge, updateBankChallenge, deleteBankChallenge,
  assignBankChallenge,
  type QBDomain, type QBSubdomain, type QBChallenge, type QBStats, type QBDifficulty,
} from '@/lib/services/question-bank.service';
import { getHackathons } from '@/lib/services/hackathon.service';
import type { Hackathon } from '@/lib/types';

const DIFFICULTY_CLS: Record<string, string> = {
  EASY:   'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  MEDIUM: 'border-amber-500/40   bg-amber-500/10   text-amber-700   dark:text-amber-300',
  HARD:   'border-red-500/40     bg-red-500/10     text-red-700     dark:text-red-300',
  INSANE: 'border-violet-500/40  bg-violet-500/10  text-violet-700  dark:text-violet-300',
};

function freshnessColor(score: number) {
  if (score >= 70) return 'text-emerald-600 dark:text-emerald-400';
  if (score >= 40) return 'text-amber-600 dark:text-amber-400';
  return 'text-red-600 dark:text-red-400';
}

export default function QuestionBankPage() {
  const [stats, setStats] = useState<QBStats | null>(null);
  const [domains, setDomains] = useState<QBDomain[]>([]);
  const [subdomains, setSubdomains] = useState<QBSubdomain[]>([]);
  const [challenges, setChallenges] = useState<QBChallenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDomainId, setSelectedDomainId] = useState<string | null>(null);
  const [selectedSubdomainId, setSelectedSubdomainId] = useState<string | null>(null);
  const [diffFilter, setDiffFilter] = useState<QBDifficulty | ''>('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showDomainCreate, setShowDomainCreate] = useState(false);
  const [editing, setEditing] = useState<QBChallenge | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [assigning, setAssigning] = useState<QBChallenge | null>(null);

  async function refresh() {
    setLoading(true);
    try {
      const [s, d, sd, c] = await Promise.all([
        getBankStats().catch(() => null),
        listDomains().catch(() => []),
        listSubdomains().catch(() => []),
        listBankChallenges({
          domainId: selectedDomainId ?? undefined,
          subdomainId: selectedSubdomainId ?? undefined,
          difficulty: diffFilter || undefined,
          q: search || undefined,
        }).catch(() => []),
      ]);
      setStats(s);
      setDomains(d);
      setSubdomains(sd);
      setChallenges(c);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [selectedDomainId, selectedSubdomainId, diffFilter]);

  const subdomainsForSelected = useMemo(
    () => subdomains.filter((s) => !selectedDomainId || s.domainId === selectedDomainId),
    [subdomains, selectedDomainId],
  );

  return (
    <div className="space-y-5">
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="absolute inset-0 mesh-hero opacity-60 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
              <Library className="size-3" /> Platform · IP Moat
            </span>
            <h1 className="mt-3 text-display text-3xl sm:text-4xl text-foreground leading-[1.05]">
              Question <span className="text-gradient-electric">Bank</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Curate the central challenge library. Orgs draw from this on event creation — never see it directly.
            </p>
          </div>

          {/* Stat strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:max-w-2xl">
            <StatTile icon={Layers} label="Domains" value={stats?.domainCount ?? 0} />
            <StatTile icon={Tag} label="Challenges" value={stats?.challengeCount ?? 0} />
            <StatTile icon={Activity} label="Assignments" value={stats?.assignmentCount ?? 0} />
            <StatTile icon={BarChart3} label="Avg freshness" value={stats?.averageFreshness ?? 0} suffix="%" />
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[260px_1fr]">
        {/* ── Domain rail ──────────────────────────────────────── */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-border bg-card">
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Domains</p>
              <button
                onClick={() => setShowDomainCreate(true)}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-secondary px-2 py-1 text-[10px] font-bold tracking-wider uppercase text-foreground hover:bg-muted transition-colors"
              >
                <FolderPlus className="size-3" /> New
              </button>
            </div>
            <div className="p-2">
              <button
                onClick={() => { setSelectedDomainId(null); setSelectedSubdomainId(null); }}
                className={cn(
                  'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
                  !selectedDomainId
                    ? 'bg-brand-soft text-primary font-semibold'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                )}
              >
                <span>All domains</span>
                <span className="tabular text-xs">{stats?.challengeCount ?? 0}</span>
              </button>
              {domains.map((d) => (
                <button
                  key={d.id}
                  onClick={() => { setSelectedDomainId(d.id); setSelectedSubdomainId(null); }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
                    selectedDomainId === d.id
                      ? 'bg-brand-soft text-primary font-semibold'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                  )}
                >
                  <span className="truncate text-left">{d.name}</span>
                  <span className="tabular text-xs flex-shrink-0">{d.challengeCount}</span>
                </button>
              ))}
              {domains.length === 0 && !loading && (
                <p className="px-3 py-4 text-xs text-muted-foreground text-center">No domains yet.</p>
              )}
            </div>
          </div>

          {selectedDomainId && subdomainsForSelected.length > 0 && (
            <div className="rounded-xl border border-border bg-card">
              <div className="border-b border-border px-4 py-3">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Subdomains</p>
              </div>
              <div className="p-2">
                <button
                  onClick={() => setSelectedSubdomainId(null)}
                  className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
                    !selectedSubdomainId ? 'bg-brand-soft text-primary font-semibold' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
                >
                  <span>All subdomains</span>
                </button>
                {subdomainsForSelected.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSelectedSubdomainId(s.id)}
                    className={cn('flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
                      selectedSubdomainId === s.id ? 'bg-brand-soft text-primary font-semibold' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
                  >
                    <span className="truncate text-left">{s.name}</span>
                    <span className="tabular text-xs flex-shrink-0">{s.challengeCount}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/[0.04] p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-amber-700 dark:text-amber-400 mb-1">
              <AlertTriangle className="size-3" /> Anti-reuse
            </p>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Each assignment burns ~35 freshness and locks the challenge from the same org for 90 days. Freshness recovers ~1.5/day.
            </p>
          </div>
        </aside>

        {/* ── Main column ─────────────────────────────────────── */}
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative flex-1 max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && refresh()}
                  placeholder="Search title or tag…"
                  className="w-full rounded-lg border border-border bg-input pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                />
              </div>
              <select
                value={diffFilter}
                onChange={(e) => setDiffFilter(e.target.value as QBDifficulty | '')}
                className="rounded-lg border border-border bg-input px-3 py-2 text-sm focus:outline-none focus:border-primary"
              >
                <option value="">All difficulties</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
                <option value="INSANE">Insane</option>
              </select>
              <button onClick={refresh} className="rounded-lg border border-border bg-card p-2 hover:bg-muted transition-colors" aria-label="Refresh">
                <RefreshCcw className="size-4" />
              </button>
            </div>
            <button
              onClick={() => setShowCreate(true)}
              disabled={domains.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold disabled:opacity-50"
            >
              <Plus className="size-4" /> New challenge
            </button>
          </div>

          {/* Challenge grid */}
          {loading ? (
            <LoadingState variant="grid" count={6} />
          ) : challenges.length === 0 ? (
            <EmptyState
              icon={Library}
              title="No challenges match"
              description={domains.length === 0
                ? 'Start by creating a domain, then add challenges.'
                : 'Try a different filter, or add a new challenge to the bank.'}
            />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {challenges.map((c) => (
                <ChallengeCard
                  key={c.id}
                  challenge={c}
                  domain={domains.find((d) => d.id === c.domainId)}
                  subdomain={subdomains.find((s) => s.id === c.subdomainId)}
                  onEdit={() => setEditing(c)}
                  onDelete={() => setDeleteId(c.id)}
                  onAssign={() => setAssigning(c)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Dialogs ──────────────────────────────────────────── */}
      {showDomainCreate && (
        <DomainModal
          onClose={() => setShowDomainCreate(false)}
          onSaved={async () => { setShowDomainCreate(false); await refresh(); }}
        />
      )}
      {(showCreate || editing) && (
        <ChallengeModal
          domains={domains}
          subdomains={subdomains}
          initial={editing}
          defaultDomainId={selectedDomainId ?? undefined}
          defaultSubdomainId={selectedSubdomainId ?? undefined}
          onClose={() => { setShowCreate(false); setEditing(null); }}
          onSaved={async () => { setShowCreate(false); setEditing(null); await refresh(); }}
        />
      )}
      {assigning && (
        <AssignModal
          challenge={assigning}
          onClose={() => setAssigning(null)}
          onAssigned={async () => { setAssigning(null); await refresh(); }}
        />
      )}
      {deleteId && (
        <ModalShell title="Delete challenge?" onClose={() => setDeleteId(null)}>
          <p className="text-sm text-muted-foreground">
            This removes it from the bank. Existing event assignments are not affected, but it will no longer be available for new assignments.
          </p>
          <div className="mt-5 flex items-center justify-end gap-2">
            <button onClick={() => setDeleteId(null)} className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium hover:bg-muted">Cancel</button>
            <button
              onClick={async () => {
                if (!deleteId) return;
                await deleteBankChallenge(deleteId);
                setDeleteId(null);
                await refresh();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-500/20"
            >
              <Trash2 className="size-4" /> Delete
            </button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}

// ── Sub-components ───────────────────────────────────────────────────
function StatTile({ icon: Icon, label, value, suffix }: { icon: React.ElementType; label: string; value: number; suffix?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card/70 backdrop-blur p-3">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="size-3.5 text-primary" />
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">{label}</p>
      </div>
      <p className="text-display tabular text-2xl text-foreground">
        <CountUp to={value} />{suffix}
      </p>
    </div>
  );
}

function ChallengeCard({ challenge, domain, subdomain, onEdit, onDelete, onAssign }: {
  challenge: QBChallenge;
  domain?: QBDomain;
  subdomain?: QBSubdomain;
  onEdit: () => void;
  onDelete: () => void;
  onAssign: () => void;
}) {
  const fresh = challenge.freshnessScore;
  return (
    <div className="rounded-xl border border-border bg-card p-4 tilt-hover flex flex-col">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {domain && (
            <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-primary">
              {domain.key}
            </span>
          )}
          {subdomain && (
            <span className="inline-block rounded-md border border-border bg-muted px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-muted-foreground">
              {subdomain.key}
            </span>
          )}
          <span className={cn('inline-block rounded-md border px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase', DIFFICULTY_CLS[challenge.difficulty])}>
            {challenge.difficulty}
          </span>
        </div>
        <span className={cn('text-display tabular text-sm', freshnessColor(fresh))}>
          {fresh}%
        </span>
      </div>

      <h3 className="text-display text-base text-foreground leading-tight line-clamp-2 mb-1">
        {challenge.title}
      </h3>
      <p className="text-xs text-muted-foreground line-clamp-2 mb-3 flex-1">
        {challenge.description}
      </p>

      <div className="flex items-center justify-between text-[11px] font-mono text-muted-foreground tabular mb-3">
        <span>{challenge.basePoints} pts</span>
        <span>·</span>
        <span>{challenge.usageCount} uses</span>
        <span>·</span>
        <span>{challenge.usedByOrgIds.length} orgs</span>
      </div>

      <div className="flex items-center gap-1.5 pt-3 border-t border-border">
        <button onClick={onAssign} className="flex-1 inline-flex items-center justify-center gap-1 rounded-md btn-electric px-2 py-1.5 text-[11px] font-bold tracking-wider uppercase">
          <Send className="size-3" /> Assign
        </button>
        <button onClick={onEdit} className="inline-flex items-center justify-center gap-1 rounded-md border border-border bg-secondary px-2 py-1.5 text-[11px] font-bold tracking-wider uppercase text-foreground hover:bg-muted transition-colors">
          <Pencil className="size-3" /> Edit
        </button>
        <button onClick={onDelete} className="inline-flex items-center justify-center rounded-md border border-red-500/30 bg-red-500/5 p-1.5 text-red-600 hover:bg-red-500/10 transition-colors" aria-label="Delete">
          <Trash2 className="size-3.5" />
        </button>
      </div>
    </div>
  );
}

// ── Modals ───────────────────────────────────────────────────────────
function ModalShell({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-border bg-card px-5 py-4">
          <h2 className="text-display text-lg text-foreground">{title}</h2>
          <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

const FIELD = 'w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20';
const LABEL = 'block text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1.5';

function DomainModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await createDomain({ name: name.trim(), key: key.trim() || name.toUpperCase().replace(/\s+/g, '_'), description: description.trim() });
      onSaved();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell title="New domain" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={LABEL}>Name *</label>
          <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Web Exploitation" autoFocus />
        </div>
        <div>
          <label className={LABEL}>Key (uppercase identifier)</label>
          <input className={cn(FIELD, 'font-mono')} value={key} onChange={(e) => setKey(e.target.value.toUpperCase())} placeholder="WEB" />
        </div>
        <div>
          <label className={LABEL}>Description</label>
          <textarea rows={3} className={FIELD} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short blurb describing this domain." />
        </div>
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
          <button type="button" onClick={onClose} className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium hover:bg-muted">Cancel</button>
          <button type="submit" disabled={saving || !name.trim()} className="inline-flex items-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold disabled:opacity-50">
            {saving ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} Create
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

interface ChallengeFormState {
  title: string;
  description: string;
  domainId: string;
  subdomainId: string;
  difficulty: QBDifficulty;
  basePoints: number;
  templateFlag: string;
  tags: string;
  attachmentUrls: string;
  hints: { text: string; pointCost: number }[];
}

function ChallengeModal({ domains, subdomains, initial, defaultDomainId, defaultSubdomainId, onClose, onSaved }: {
  domains: QBDomain[];
  subdomains: QBSubdomain[];
  initial?: QBChallenge | null;
  defaultDomainId?: string;
  defaultSubdomainId?: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<ChallengeFormState>(() => ({
    title: initial?.title ?? '',
    description: initial?.description ?? '',
    domainId: initial?.domainId ?? defaultDomainId ?? domains[0]?.id ?? '',
    subdomainId: initial?.subdomainId ?? defaultSubdomainId ?? '',
    difficulty: (initial?.difficulty ?? 'MEDIUM') as QBDifficulty,
    basePoints: initial?.basePoints ?? 200,
    templateFlag: initial?.templateFlag ?? 'HACKFLOW{}',
    tags: initial?.tags?.join(', ') ?? '',
    attachmentUrls: initial?.attachmentUrls?.join('\n') ?? '',
    hints: initial?.hints?.map((h) => ({ text: h.text, pointCost: h.pointCost })) ?? [],
  }));
  const [saving, setSaving] = useState(false);
  const [showNewSubdomain, setShowNewSubdomain] = useState(false);
  const [newSubdomainName, setNewSubdomainName] = useState('');

  const availableSubdomains = subdomains.filter((s) => s.domainId === form.domainId);

  function update<K extends keyof ChallengeFormState>(k: K, v: ChallengeFormState[K]) {
    setForm((p) => ({ ...p, [k]: v }));
  }

  async function handleAddSubdomain() {
    if (!newSubdomainName.trim() || !form.domainId) return;
    const sd = await createSubdomain({
      domainId: form.domainId,
      name: newSubdomainName.trim(),
      key: newSubdomainName.trim().toUpperCase().replace(/\s+/g, '_'),
    });
    update('subdomainId', sd.id);
    setShowNewSubdomain(false);
    setNewSubdomainName('');
    // Parent will refresh on save; for now we just stash it locally.
    subdomains.push(sd);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.domainId) return;
    const dom = domains.find((d) => d.id === form.domainId);
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      domainId: form.domainId,
      subdomainId: form.subdomainId || undefined,
      category: dom?.key,
      difficulty: form.difficulty,
      basePoints: Number(form.basePoints) || 0,
      templateFlag: form.templateFlag.trim() || 'HACKFLOW{}',
      tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
      attachmentUrls: form.attachmentUrls.split('\n').map((u) => u.trim()).filter(Boolean),
      hints: form.hints
        .filter((h) => h.text.trim())
        .map((h, i) => ({ id: `h${i + 1}`, order: i + 1, text: h.text.trim(), pointCost: Number(h.pointCost) || 0 })),
    };
    setSaving(true);
    try {
      if (initial) await updateBankChallenge(initial.id, payload);
      else await createBankChallenge(payload);
      onSaved();
    } finally { setSaving(false); }
  }

  return (
    <ModalShell title={initial ? 'Edit challenge' : 'New challenge'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className={LABEL}>Title *</label>
          <input className={FIELD} value={form.title} onChange={(e) => update('title', e.target.value)} placeholder="e.g. JWT, the J is for Junk" autoFocus />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={LABEL}>Domain *</label>
            <select className={FIELD} value={form.domainId} onChange={(e) => { update('domainId', e.target.value); update('subdomainId', ''); }}>
              {domains.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={cn(LABEL, 'mb-0')}>Subdomain</label>
              <button type="button" onClick={() => setShowNewSubdomain((v) => !v)} className="text-[10px] font-bold tracking-wider uppercase text-primary hover:underline">
                {showNewSubdomain ? 'cancel' : '+ new'}
              </button>
            </div>
            {showNewSubdomain ? (
              <div className="flex gap-1.5">
                <input className={cn(FIELD, 'flex-1')} value={newSubdomainName} onChange={(e) => setNewSubdomainName(e.target.value)} placeholder="e.g. JWT" />
                <button type="button" onClick={handleAddSubdomain} className="rounded-lg btn-electric px-3 text-xs font-bold">Add</button>
              </div>
            ) : (
              <select className={FIELD} value={form.subdomainId} onChange={(e) => update('subdomainId', e.target.value)}>
                <option value="">— None —</option>
                {availableSubdomains.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            )}
          </div>
        </div>

        <div>
          <label className={LABEL}>Description</label>
          <textarea rows={4} className={FIELD} value={form.description} onChange={(e) => update('description', e.target.value)} placeholder="What's the challenge? Keep it tight and evocative." />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className={LABEL}>Difficulty</label>
            <select className={FIELD} value={form.difficulty} onChange={(e) => update('difficulty', e.target.value as QBDifficulty)}>
              <option value="EASY">Easy</option>
              <option value="MEDIUM">Medium</option>
              <option value="HARD">Hard</option>
              <option value="INSANE">Insane</option>
            </select>
          </div>
          <div>
            <label className={LABEL}>Base points</label>
            <input type="number" className={cn(FIELD, 'tabular')} value={form.basePoints} onChange={(e) => update('basePoints', Number(e.target.value))} min={0} />
          </div>
          <div>
            <label className={LABEL}>Template flag</label>
            <input className={cn(FIELD, 'font-mono')} value={form.templateFlag} onChange={(e) => update('templateFlag', e.target.value)} placeholder="HACKFLOW{}" />
          </div>
        </div>

        <div>
          <label className={LABEL}>Tags (comma-separated)</label>
          <input className={cn(FIELD, 'font-mono text-xs')} value={form.tags} onChange={(e) => update('tags', e.target.value)} placeholder="xss, csp-bypass, cookie-theft" />
        </div>

        <div>
          <label className={LABEL}>Attachment URLs (one per line)</label>
          <textarea rows={2} className={cn(FIELD, 'font-mono text-xs')} value={form.attachmentUrls} onChange={(e) => update('attachmentUrls', e.target.value)} />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className={cn(LABEL, 'mb-0')}>Hints</label>
            <button type="button" onClick={() => update('hints', [...form.hints, { text: '', pointCost: 10 }])} className="text-[10px] font-bold tracking-wider uppercase text-primary hover:underline">
              + add hint
            </button>
          </div>
          <div className="space-y-2">
            {form.hints.map((h, i) => (
              <div key={i} className="flex items-start gap-2">
                <input
                  className={cn(FIELD, 'flex-1')}
                  value={h.text}
                  onChange={(e) => update('hints', form.hints.map((x, j) => j === i ? { ...x, text: e.target.value } : x))}
                  placeholder={`Hint #${i + 1}`}
                />
                <input
                  type="number"
                  className={cn(FIELD, 'w-20 tabular')}
                  value={h.pointCost}
                  onChange={(e) => update('hints', form.hints.map((x, j) => j === i ? { ...x, pointCost: Number(e.target.value) } : x))}
                  min={0}
                />
                <button type="button" onClick={() => update('hints', form.hints.filter((_, j) => j !== i))} className="p-2 text-red-600 hover:bg-red-500/10 rounded">
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
            {form.hints.length === 0 && (
              <p className="text-xs text-muted-foreground italic">No hints. Hints deduct points when revealed in-game.</p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-4 border-t border-border">
          {initial && (
            <button
              type="button"
              onClick={async () => {
                await updateBankChallenge(initial.id, { isRetired: !initial.isRetired });
                onSaved();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-bold tracking-wider uppercase hover:bg-muted"
            >
              <Archive className="size-3.5" /> {initial.isRetired ? 'Unretire' : 'Retire'}
            </button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <button type="button" onClick={onClose} className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium hover:bg-muted">Cancel</button>
            <button type="submit" disabled={saving || !form.title.trim()} className="inline-flex items-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold disabled:opacity-50">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              {initial ? 'Save changes' : 'Create'}
            </button>
          </div>
        </div>
      </form>
    </ModalShell>
  );
}

function AssignModal({ challenge, onClose, onAssigned }: {
  challenge: QBChallenge;
  onClose: () => void;
  onAssigned: () => void;
}) {
  const [events, setEvents] = useState<Hackathon[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [hackathonId, setHackathonId] = useState('');
  const [pointsOverride, setPointsOverride] = useState<number | ''>('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ flag: string; points: number } | null>(null);

  useEffect(() => {
    getHackathons({})
      .then((p) => {
        // Open or upcoming events only — already-completed ones aren't useful.
        const eligible = p.data.filter((h) => ['DRAFT', 'PUBLISHED', 'ACTIVE', 'UPCOMING'].includes(h.status as string));
        setEvents(eligible);
        if (eligible[0]) setHackathonId(eligible[0].id);
      })
      .catch(() => setEvents([]))
      .finally(() => setLoadingEvents(false));
  }, []);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!hackathonId) return;
    const target = events.find((x) => x.id === hackathonId);
    setSaving(true);
    try {
      const r = await assignBankChallenge({
        bankChallengeId: challenge.id,
        hackathonId,
        organizationId: target?.institutionId,
        pointsOverride: pointsOverride === '' ? undefined : Number(pointsOverride),
      });
      setResult({ flag: r.flagAssigned, points: r.points });
    } finally { setSaving(false); }
  }

  return (
    <ModalShell title="Assign to event" onClose={onClose}>
      {result ? (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-emerald-700 dark:text-emerald-300">
            <CheckCircle className="size-6 flex-shrink-0" />
            <div>
              <p className="text-display text-base">Challenge assigned.</p>
              <p className="text-xs opacity-80">A per-event flag was generated. Freshness dropped by 35.</p>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1.5">Rotated flag (shown once)</p>
            <code className="block rounded-lg border border-border bg-muted px-3 py-2 font-mono text-sm break-all">{result.flag}</code>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Tag className="size-3.5" /> Points: <span className="tabular text-foreground">{result.points}</span>
          </div>
          <div className="pt-3 border-t border-border flex items-center justify-end">
            <button onClick={onAssigned} className="rounded-lg btn-electric px-4 py-2 text-sm font-bold">Done</button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleAssign} className="space-y-4">
          <div className="rounded-lg border border-border bg-muted/40 p-3">
            <p className="text-display text-sm text-foreground leading-tight">{challenge.title}</p>
            <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
              {challenge.category} · {challenge.difficulty} · {challenge.basePoints} pts · fresh {challenge.freshnessScore}%
            </p>
          </div>

          <div>
            <label className={LABEL}>Target event *</label>
            {loadingEvents ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground"><Loader2 className="size-3 animate-spin" /> Loading events…</div>
            ) : events.length === 0 ? (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                <CalendarDays className="size-3.5" /> No eligible events. Assignment requires a DRAFT/PUBLISHED/ACTIVE event.
              </div>
            ) : (
              <select className={FIELD} value={hackathonId} onChange={(e) => setHackathonId(e.target.value)}>
                {events.map((h) => (
                  <option key={h.id} value={h.id}>{h.title} — {h.status}</option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className={LABEL}>Points override (optional)</label>
            <input
              type="number"
              className={cn(FIELD, 'tabular')}
              value={pointsOverride}
              onChange={(e) => setPointsOverride(e.target.value === '' ? '' : Number(e.target.value))}
              placeholder={String(challenge.basePoints)}
              min={0}
            />
          </div>

          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-[11px] text-muted-foreground">
            <p className="flex items-center gap-1.5 font-bold text-primary mb-1">
              <Sparkles className="size-3" /> Flag rotation
            </p>
            A unique HACKFLOW{`{...}`} flag will be generated for this event. The bank entry is reuse-locked for the org for 90 days.
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button type="button" onClick={onClose} className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium hover:bg-muted">Cancel</button>
            <button type="submit" disabled={saving || !hackathonId} className="inline-flex items-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold disabled:opacity-50">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Assign challenge
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
