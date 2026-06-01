'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Search, Lock, Unlock, ExternalLink } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { getHackathons } from '@/lib/services/hackathon.service';
import { getSubmissionsAdmin, lockSubmission, unlockSubmission } from '@/lib/services/admin.service';
import { formatDateTime } from '@/lib/utils';
import { FileText } from 'lucide-react';
import type { Submission, Hackathon } from '@/lib/types';

export default function AdminSubmissionsPage() {
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [selectedHackathon, setSelectedHackathon] = useState<string>('');
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [toggling, setToggling] = useState<string | null>(null);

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
        const data = await getSubmissionsAdmin(selectedHackathon);
        setSubmissions(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [selectedHackathon]);

  async function handleToggleLock(sub: Submission) {
    setToggling(sub.id);
    try {
      if (sub.isLocked) {
        await unlockSubmission(sub.id);
      } else {
        await lockSubmission(sub.id);
      }
      setSubmissions((prev) =>
        prev.map((s) => (s.id === sub.id ? { ...s, isLocked: !s.isLocked } : s))
      );
    } finally {
      setToggling(null);
    }
  }

  const filtered = submissions.filter((s) =>
    s.projectTitle.toLowerCase().includes(search.toLowerCase()) ||
    s.team?.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppShell>
      <PageHeader
        title="Submissions"
        description="Monitor and manage project submissions."
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Submissions' }]}
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center max-w-4xl">
        <select
          value={selectedHackathon}
          onChange={(e) => setSelectedHackathon(e.target.value)}
          className="rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
        >
          {hackathons.map((h) => (
            <option key={h.id} value={h.id}>{h.title}</option>
          ))}
        </select>
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search submissions..."
            className="w-full rounded-lg border border-border bg-input pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          />
        </div>
      </div>

      {loading ? (
        <LoadingState variant="list" count={5} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={FileText} title="No submissions found" description="No submissions match your filters." />
      ) : (
        <div className="max-w-4xl rounded-xl border border-border bg-card overflow-hidden">
          <div className="hidden sm:grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wide">
            <span>Project</span>
            <span>Status</span>
            <span>Submitted</span>
            <span>Lock</span>
            <span className="w-8" />
          </div>
          <div className="divide-y divide-border">
            {filtered.map((sub) => (
              <div key={sub.id} className="flex items-center gap-4 px-5 py-3.5 sm:grid sm:grid-cols-[1fr_auto_auto_auto_auto]">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{sub.projectTitle}</p>
                  {sub.team && <p className="text-xs text-muted-foreground">{sub.team.name}</p>}
                </div>
                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                  sub.isLocked ? 'bg-zinc-500/10 text-zinc-400' : sub.isDraft ? 'bg-amber-500/10 text-amber-400' : 'bg-green-500/10 text-green-400'
                }`}>
                  {sub.isLocked ? 'Locked' : sub.isDraft ? 'Draft' : 'Submitted'}
                </span>
                <span className="text-xs text-muted-foreground hidden sm:block">
                  {sub.submittedAt ? formatDateTime(sub.submittedAt) : '—'}
                </span>
                <button
                  onClick={() => handleToggleLock(sub)}
                  disabled={toggling === sub.id}
                  title={sub.isLocked ? 'Unlock submission' : 'Lock submission'}
                  className={`rounded p-1.5 transition-colors ${sub.isLocked ? 'text-zinc-400 hover:text-foreground' : 'text-muted-foreground hover:text-amber-400'} disabled:opacity-40`}
                >
                  {sub.isLocked ? <Unlock className="size-4" /> : <Lock className="size-4" />}
                </button>
                <Link
                  href={`/submission/${sub.id}`}
                  className="rounded p-1 text-muted-foreground hover:text-primary transition-colors"
                >
                  <ExternalLink className="size-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
