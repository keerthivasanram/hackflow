'use client';

import { useState, useEffect, useMemo } from 'react';
import { Activity as ActivityIcon, Pause, Play } from 'lucide-react';
import { ActivityFeed } from '@/components/platform/ActivityFeed';
import { getActivityFeed } from '@/lib/services/platform.service';
import { cn } from '@/lib/utils';
import type { ActivityItem } from '@/lib/types';

type SevFilter = 'ALL' | 'info' | 'warning' | 'critical';

const FILTERS: { key: SevFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'info', label: 'Info' },
  { key: 'warning', label: 'Warning' },
  { key: 'critical', label: 'Critical' },
];

export default function LiveActivityPage() {
  const [feed, setFeed] = useState<ActivityItem[]>([]);
  const [filter, setFilter] = useState<SevFilter>('ALL');
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    let on = true;
    const tick = () => getActivityFeed().then((f) => on && !paused && setFeed(f));
    tick();
    const id = setInterval(tick, 5000);
    return () => { on = false; clearInterval(id); };
  }, [paused]);

  const filtered = useMemo(
    () => (filter === 'ALL' ? feed : feed.filter((f) => f.severity === filter)),
    [feed, filter],
  );

  const counts = useMemo(() => ({
    critical: feed.filter((f) => f.severity === 'critical').length,
    warning: feed.filter((f) => f.severity === 'warning').length,
    info: feed.filter((f) => f.severity === 'info').length,
  }), [feed]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="mono-label-sm text-emerald-400">// MONITOR</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-foreground">
            Live Activity
            <span className="flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5">
              <span className={cn('size-1.5 rounded-full bg-emerald-400', !paused && 'pulse-emerald')} />
              <span className="mono-label-sm text-emerald-300">{paused ? 'PAUSED' : 'LIVE'}</span>
            </span>
          </h1>
          <p className="mt-1 text-sm text-slate-400">Realtime operational stream across all organizations. Polls every 5s.</p>
        </div>
        <button onClick={() => setPaused((p) => !p)}
          className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-muted">
          {paused ? <Play className="size-3.5" /> : <Pause className="size-3.5" />} {paused ? 'Resume' : 'Pause'}
        </button>
      </div>

      {/* Severity counts */}
      <div className="grid grid-cols-3 gap-3">
        {([['critical', counts.critical, 'red'], ['warning', counts.warning, 'amber'], ['info', counts.info, 'emerald']] as const).map(([sev, n, tone]) => (
          <div key={sev} className={cn('rounded-xl border p-3', {
            red: 'border-red-500/30 bg-red-500/5',
            amber: 'border-amber-500/30 bg-amber-500/5',
            emerald: 'border-emerald-500/30 bg-emerald-500/5',
          }[tone])}>
            <p className={cn('text-xl font-extrabold tabular-nums', { red: 'text-red-300', amber: 'text-amber-300', emerald: 'text-emerald-300' }[tone])}>{n}</p>
            <p className="mono-label-sm mt-0.5 capitalize text-slate-500">{sev}</p>
          </div>
        ))}
      </div>

      {/* Filter chips */}
      <div className="flex gap-2">
        {FILTERS.map((f) => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={cn('mono-label-sm rounded-md border px-3 py-1.5 transition-all',
              filter === f.key ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' : 'border-border bg-card text-slate-400 hover:border-slate-700')}>
            {f.label}
          </button>
        ))}
      </div>

      <section className="rounded-xl border border-border bg-card p-5">
        {filtered.length === 0 ? (
          <p className="py-12 text-center text-sm text-slate-500">
            <ActivityIcon className="mx-auto mb-2 size-5 text-slate-600" />
            No activity for this filter.
          </p>
        ) : (
          <ActivityFeed items={filtered} />
        )}
      </section>
    </div>
  );
}
