'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  ShieldAlert, Loader2, Check, X, FileCode2, Users, CalendarDays, User, UserPlus, Building2,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { getModerationFlags, resolveFlag, dismissFlag } from '@/lib/services/platform.service';
import { useAuth } from '@/hooks/useAuth';
import { cn, timeAgo } from '@/lib/utils';
import type { ModerationFlag, FlagStatus, FlagSeverity, FlagType } from '@/lib/types';

const SEVERITY_CLS: Record<FlagSeverity, string> = {
  LOW: 'bg-slate-500/10 text-slate-300 border-slate-600/40',
  MEDIUM: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
  HIGH: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  CRITICAL: 'bg-red-500/10 text-red-300 border-red-500/30',
};

const STATUS_CLS: Record<FlagStatus, string> = {
  OPEN: 'bg-red-500/10 text-red-300 border-red-500/30',
  REVIEWING: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  RESOLVED: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  DISMISSED: 'bg-slate-500/10 text-slate-400 border-slate-600/40',
};

const TYPE_ICON: Record<FlagType, React.ElementType> = {
  SUBMISSION: FileCode2, TEAM: Users, EVENT: CalendarDays, USER: User, REGISTRATION: UserPlus,
};

const FILTERS: (FlagStatus | 'ALL')[] = ['ALL', 'OPEN', 'REVIEWING', 'RESOLVED', 'DISMISSED'];

export default function ModerationPage() {
  const { user } = useAuth();
  const actor = user?.name ?? 'Platform Moderator';
  const [flags, setFlags] = useState<ModerationFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FlagStatus | 'ALL'>('OPEN');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    getModerationFlags().then(setFlags).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (filter === 'ALL' ? flags : flags.filter((f) => f.status === filter)),
    [flags, filter],
  );

  async function act(id: string, action: 'resolve' | 'dismiss') {
    setBusy(id);
    try {
      if (action === 'resolve') await resolveFlag(id, actor);
      else await dismissFlag(id, actor);
      setFlags((fs) => fs.map((f) => (f.id === id ? { ...f, status: action === 'resolve' ? 'RESOLVED' : 'DISMISSED' } : f)));
    } finally {
      setBusy(null);
    }
  }

  const openCount = flags.filter((f) => f.status === 'OPEN').length;
  const criticalCount = flags.filter((f) => f.severity === 'CRITICAL' && f.status === 'OPEN').length;

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// GOVERNANCE</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Moderation</h1>
        <p className="mt-1 text-sm text-slate-400">Abuse, plagiarism, and integrity flags across the platform.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
          <p className="text-2xl font-extrabold tabular-nums text-red-300">{openCount}</p>
          <p className="mono-label-sm mt-1 text-slate-500">Open Flags</p>
        </div>
        <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4">
          <p className="text-2xl font-extrabold tabular-nums text-red-300">{criticalCount}</p>
          <p className="mono-label-sm mt-1 text-slate-500">Critical</p>
        </div>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4">
          <p className="text-2xl font-extrabold tabular-nums text-emerald-300">{flags.filter((f) => f.status === 'RESOLVED').length}</p>
          <p className="mono-label-sm mt-1 text-slate-500">Resolved</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={cn('mono-label-sm rounded-md border px-3 py-1.5 transition-all',
              filter === s ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' : 'border-border bg-card text-slate-400 hover:border-slate-700')}>
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-slate-500" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={ShieldAlert} title="Queue clear" description="No flags match this filter." />
      ) : (
        <div className="space-y-3">
          {filtered.map((f) => {
            const Icon = TYPE_ICON[f.type] ?? ShieldAlert;
            const closed = f.status === 'RESOLVED' || f.status === 'DISMISSED';
            return (
              <div key={f.id} className="flex items-start gap-4 rounded-xl border border-border bg-card p-4">
                <div className={cn('flex size-10 flex-shrink-0 items-center justify-center rounded-lg border', SEVERITY_CLS[f.severity])}>
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-foreground">{f.target}</p>
                    <span className={cn('rounded-md border px-2 py-0.5 mono-label-sm', SEVERITY_CLS[f.severity])}>{f.severity}</span>
                    <span className={cn('rounded-md border px-2 py-0.5 mono-label-sm', STATUS_CLS[f.status])}>{f.status}</span>
                    <span className="mono-label-sm text-slate-500">{f.type}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-300">{f.reason}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                    {f.org && <span className="flex items-center gap-1"><Building2 className="size-3.5" />{f.org}</span>}
                    <span className="text-slate-600">·</span>
                    <span>{timeAgo(f.createdAt)}</span>
                  </div>
                </div>
                {!closed && (
                  <div className="flex flex-shrink-0 gap-2">
                    <button onClick={() => act(f.id, 'resolve')} disabled={busy === f.id}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 glow-cyan transition-all hover:bg-emerald-400 disabled:opacity-50">
                      {busy === f.id ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Resolve
                    </button>
                    <button onClick={() => act(f.id, 'dismiss')} disabled={busy === f.id}
                      className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-muted disabled:opacity-50">
                      <X className="size-3.5" /> Dismiss
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
