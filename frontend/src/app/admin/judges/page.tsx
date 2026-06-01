'use client';

import { useState, useEffect } from 'react';
import { Search, X, Plus, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { getHackathons } from '@/lib/services/hackathon.service';
import { getHackathonJudges, assignJudge, removeJudge } from '@/lib/services/admin.service';
import { Gavel } from 'lucide-react';
import { toast } from '@/store/toastStore';
import type { Hackathon, Judge } from '@/lib/types';

export default function AdminJudgesPage() {
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [selectedHackathon, setSelectedHackathon] = useState<string>('');
  const [judges, setJudges] = useState<Judge[]>([]);
  const [loading, setLoading] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignError, setAssignError] = useState('');

  useEffect(() => {
    async function loadHackathons() {
      const result = await getHackathons({ status: 'ALL' });
      const list: Hackathon[] = result.data ?? result;
      setHackathons(list);
      if (list.length > 0) setSelectedHackathon(list[0].id);
    }
    loadHackathons();
  }, []);

  useEffect(() => {
    if (!selectedHackathon) return;
    async function load() {
      setLoading(true);
      try {
        const data = await getHackathonJudges(selectedHackathon);
        setJudges(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [selectedHackathon]);

  async function handleAssign(e: React.FormEvent) {
    e.preventDefault();
    if (!emailInput.trim() || !selectedHackathon) return;
    setAssigning(true);
    setAssignError('');
    try {
      const judge = await assignJudge(selectedHackathon, emailInput.trim());
      setJudges((prev) => [...prev, judge as Judge]);
      setEmailInput('');
      toast.success('Judge assigned', `${(judge as Judge).user?.name ?? emailInput.trim()} can now score this hackathon.`);
    } catch (err) {
      setAssignError(err instanceof Error ? err.message : 'Failed to assign judge. Ensure the user exists and has JUDGE role.');
    } finally {
      setAssigning(false);
    }
  }

  async function handleRemove(judgeId: string) {
    await removeJudge(judgeId);
    setJudges((prev) => prev.filter((j) => j.id !== judgeId));
    toast.info('Judge removed', 'They were removed from the judging panel.');
  }

  return (
    <AppShell>
      <PageHeader
        title="Judge Assignment"
        description="Assign judges to hackathons for project scoring."
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Judges' }]}
      />

      <div className="max-w-2xl space-y-5">
        {/* Hackathon selector */}
        <div className="rounded-xl border border-border bg-card p-5">
          <label className="block text-sm font-medium text-foreground mb-1.5">Select Hackathon</label>
          <select
            value={selectedHackathon}
            onChange={(e) => setSelectedHackathon(e.target.value)}
            className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          >
            {hackathons.map((h) => (
              <option key={h.id} value={h.id}>{h.title}</option>
            ))}
          </select>
        </div>

        {/* Assign judge */}
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
            <Plus className="size-4" /> Assign Judge
          </h3>
          <form onSubmit={handleAssign} className="flex gap-2">
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="judge@example.com"
              className="flex-1 rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
            />
            <button
              type="submit"
              disabled={assigning || !emailInput}
              className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {assigning ? <Loader2 className="size-4 animate-spin" /> : <Gavel className="size-4" />}
              Assign
            </button>
          </form>
          {assignError && <p className="mt-2 text-xs text-red-500">{assignError}</p>}
          <p className="mt-2 text-xs text-muted-foreground">The user must already have the JUDGE role. Assign the role in the Users page first.</p>
        </div>

        {/* Assigned judges */}
        {loading ? (
          <LoadingState variant="list" count={3} />
        ) : (
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">
              Assigned Judges ({judges.length})
            </h3>
            {judges.length === 0 ? (
              <p className="text-sm text-muted-foreground">No judges assigned to this hackathon yet.</p>
            ) : (
              <div className="space-y-2">
                {judges.map((j) => (
                  <div key={j.id} className="flex items-center gap-3 rounded-lg border border-border px-4 py-3">
                    <AvatarWithFallback name={j.user?.name ?? 'Judge'} avatarUrl={j.user?.avatarUrl} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{j.user?.name ?? 'Unknown'}</p>
                      <p className="text-xs text-muted-foreground">{j.user?.email ?? ''}</p>
                    </div>
                    <ConfirmDialog
                      trigger={
                        <button className="rounded p-1 text-muted-foreground hover:text-red-400 transition-colors">
                          <X className="size-4" />
                        </button>
                      }
                      title="Remove judge?"
                      description={`Remove ${j.user?.name ?? 'this judge'} from this hackathon's judging panel?`}
                      confirmLabel="Remove"
                      variant="danger"
                      onConfirm={() => handleRemove(j.id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
