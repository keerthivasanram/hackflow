'use client';

import { cn } from '@/lib/utils';

interface Datum { label: string; value: number }

/** Lightweight horizontal bar chart for platform analytics — no chart lib. */
export function MiniBars({ data, accent = 'emerald', unit }: { data: Datum[]; accent?: 'emerald' | 'amber' | 'blue'; unit?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const bar = {
    emerald: 'bg-gradient-to-r from-indigo-500 to-violet-500',
    amber: 'bg-gradient-to-r from-amber-500 to-orange-500',
    blue: 'bg-gradient-to-r from-blue-500 to-cyan-500',
  }[accent];

  return (
    <div className="space-y-2.5">
      {data.map((d) => (
        <div key={d.label}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-muted-foreground">{d.label}</span>
            <span className="font-semibold tabular-nums text-foreground">{d.value.toLocaleString()}{unit ?? ''}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div className={cn('h-full rounded-full transition-all', bar)} style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/** Sparkline-ish vertical bars for a time series. */
export function TrendBars({ data, accent = 'emerald' }: { data: Datum[]; accent?: 'emerald' | 'amber' | 'blue' }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const bar = {
    emerald: 'bg-gradient-to-t from-indigo-500 to-violet-500',
    amber: 'bg-gradient-to-t from-amber-500 to-orange-500',
    blue: 'bg-gradient-to-t from-blue-500 to-cyan-500',
  }[accent];
  return (
    <div className="flex h-32 items-end gap-2">
      {data.map((d) => (
        <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
          <div className="flex w-full flex-1 items-end">
            <div className={cn('w-full rounded-t transition-all', bar)} style={{ height: `${(d.value / max) * 100}%` }} title={`${d.label}: ${d.value}`} />
          </div>
          <span className="mono-label-sm text-subtle">{d.label}</span>
        </div>
      ))}
    </div>
  );
}
