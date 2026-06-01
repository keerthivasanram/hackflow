'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Shield, Plus, Trash2, Loader2, ArrowLeft, Flag, Lightbulb, Lock, Eye } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { Can } from '@/components/auth/Can';
import { getChallenges, createChallenge, type CreateChallengeInput } from '@/lib/services/challenge.service';
import { cn } from '@/lib/utils';
import type { Challenge, ChallengeCategory, ChallengeDifficulty } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

const CATEGORIES: ChallengeCategory[] = ['WEB', 'CRYPTO', 'REVERSE_ENG', 'PWN', 'FORENSICS', 'OSINT', 'MOBILE', 'CLOUD', 'HARDWARE', 'MISC'];
const DIFFICULTIES: ChallengeDifficulty[] = ['EASY', 'MEDIUM', 'HARD', 'INSANE'];
const INPUT = 'w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20';

interface HintDraft { text: string; pointCost: number }

export default function ManageChallengesPage({ params }: Props) {
  const { id } = use(params);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '', description: '', category: 'WEB' as ChallengeCategory,
    difficulty: 'EASY' as ChallengeDifficulty, basePoints: 100, flag: '', attachmentUrl: '',
  });
  const [hints, setHints] = useState<HintDraft[]>([]);

  useEffect(() => {
    getChallenges(id).then(setChallenges).finally(() => setLoading(false));
  }, [id]);

  function resetForm() {
    setForm({ title: '', description: '', category: 'WEB', difficulty: 'EASY', basePoints: 100, flag: '', attachmentUrl: '' });
    setHints([]);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.flag) return;
    setSaving(true);
    try {
      const input: CreateChallengeInput = {
        hackathonId: id,
        title: form.title,
        description: form.description,
        category: form.category,
        difficulty: form.difficulty,
        basePoints: form.basePoints,
        flag: form.flag,
        attachmentUrl: form.attachmentUrl || undefined,
        hints,
      };
      const created = await createChallenge(input);
      setChallenges((c) => [created, ...c]);
      resetForm();
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;

  return (
    <AppShell>
      <Link href={`/hackathon/${id}`} className="mb-4 inline-flex items-center gap-1.5 mono-label-sm text-muted-foreground hover:text-primary transition-colors">
        <ArrowLeft className="size-3.5" /> BACK TO EVENT
      </Link>

      <PageHeader
        title="Challenge Manager"
        description="Create and manage CTF challenges. Flags are hashed server-side and never exposed."
        breadcrumbs={[{ label: 'Events', href: '/hackathon' }, { label: 'Manage', href: `/hackathon/${id}` }, { label: 'Challenges' }]}
        actions={
          <Can permission="challenge:create">
            <button onClick={() => setShowForm((s) => !s)} className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all">
              <Plus className="size-4" /> New Challenge
            </button>
          </Can>
        }
      />

      {/* Create form */}
      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-foreground mb-1.5">Title</label>
              <input value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={INPUT} placeholder="SQL Wonderland" required />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
              <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={3} className={`${INPUT} resize-none`} placeholder="Describe the challenge / target URL" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Category</label>
              <select value={form.category} onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as ChallengeCategory }))} className={INPUT}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Difficulty</label>
              <select value={form.difficulty} onChange={(e) => setForm((f) => ({ ...f, difficulty: e.target.value as ChallengeDifficulty }))} className={INPUT}>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Points</label>
              <input type="number" min={50} value={form.basePoints} onChange={(e) => setForm((f) => ({ ...f, basePoints: Number(e.target.value) }))} className={INPUT} />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Attachment URL (optional)</label>
              <input type="url" value={form.attachmentUrl} onChange={(e) => setForm((f) => ({ ...f, attachmentUrl: e.target.value }))} className={INPUT} placeholder="https://files…/challenge.zip" />
            </div>
            <div className="sm:col-span-2">
              <label className="flex items-center gap-1.5 text-sm font-medium text-foreground mb-1.5">
                <Lock className="size-3.5 text-primary" /> Flag
              </label>
              <input value={form.flag} onChange={(e) => setForm((f) => ({ ...f, flag: e.target.value }))} className={`${INPUT} font-mono`} placeholder="HACKFLOW{your_secret_flag}" required />
              <p className="mt-1 text-[11px] text-muted-foreground">Hashed server-side on save. Never stored in plaintext or sent back to any browser.</p>
            </div>
          </div>

          {/* Hints */}
          <div>
            <p className="text-sm font-medium text-foreground mb-2 flex items-center gap-1.5"><Lightbulb className="size-3.5 text-amber-400" /> Hints</p>
            {hints.map((h, i) => (
              <div key={i} className="grid grid-cols-[1fr_120px_auto] gap-2 mb-2">
                <input value={h.text} onChange={(e) => { const hs = [...hints]; hs[i] = { ...hs[i], text: e.target.value }; setHints(hs); }} placeholder="Hint text" className={INPUT} />
                <input type="number" min={0} value={h.pointCost} onChange={(e) => { const hs = [...hints]; hs[i] = { ...hs[i], pointCost: Number(e.target.value) }; setHints(hs); }} placeholder="Penalty" className={INPUT} title="Penalty points" />
                <button type="button" onClick={() => setHints(hints.filter((_, k) => k !== i))} className="flex size-10 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-red-400 hover:bg-red-500/10"><Trash2 className="size-4" /></button>
              </div>
            ))}
            <button type="button" onClick={() => setHints([...hints, { text: '', pointCost: 10 }])} className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"><Plus className="size-4" /> Add Hint</button>
          </div>

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={() => { resetForm(); setShowForm(false); }} className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
            <button type="submit" disabled={saving || !form.title || !form.flag} className="flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all">
              {saving && <Loader2 className="size-4 animate-spin" />} Create Challenge
            </button>
          </div>
        </form>
      )}

      {/* Challenge list */}
      {challenges.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/30 p-12 text-center">
          <Shield className="size-10 text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No challenges yet. Create your first one.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {challenges.map((ch) => (
            <div key={ch.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex size-9 items-center justify-center rounded-lg bg-red-500/10 text-red-400"><Flag className="size-4" /></div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{ch.title}</p>
                <p className="mono-label-sm text-muted-foreground mt-0.5">{ch.category.replace('_', ' ')} · {ch.difficulty} · {ch.basePoints} pts</p>
              </div>
              <span className={cn('mono-label-sm rounded-md border px-2 py-0.5', ch.isReleased ? 'border-primary/30 bg-primary/10 text-primary' : 'border-border bg-muted text-muted-foreground')}>
                {ch.isReleased ? 'RELEASED' : 'DRAFT'}
              </span>
              <Link href={`/hackathon/${id}/challenges/${ch.id}`} className="rounded p-1.5 text-muted-foreground hover:text-primary transition-colors" title="Preview">
                <Eye className="size-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
