'use client';

// Lifecycle chip — Phase 3.
// Shows the event's effective status with a contextual countdown ("ends in 2h 14m").
// Use anywhere an event card/hero needs a single-glance time signal.

import { useEffect, useState } from 'react';
import { Clock, Lock, CheckCircle, Archive, AlertCircle, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Hackathon, HackathonStatus } from '@/lib/types';

const STATUS_STYLE: Record<HackathonStatus, { cls: string; icon: React.ElementType; label: string }> = {
  DRAFT:          { cls: 'border-border bg-muted text-muted-foreground',                                                  icon: AlertCircle, label: 'Draft' },
  PENDING_REVIEW: { cls: 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',                        icon: Clock,       label: 'Pending review' },
  PUBLISHED:      { cls: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',                                icon: CheckCircle, label: 'Published' },
  UPCOMING:       { cls: 'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',                                icon: Clock,       label: 'Upcoming' },
  ACTIVE:         { cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 pulse-live',     icon: Zap,         label: 'Live' },
  JUDGING:        { cls: 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',                    icon: Lock,        label: 'Judging' },
  COMPLETED:      { cls: 'border-border bg-muted text-foreground',                                                         icon: CheckCircle, label: 'Completed' },
  REJECTED:       { cls: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',                                icon: AlertCircle, label: 'Rejected' },
  ARCHIVED:       { cls: 'border-border bg-muted/50 text-muted-foreground',                                                icon: Archive,     label: 'Archived' },
};

function formatCountdown(ms: number): string {
  if (ms <= 0) return 'now';
  const total = Math.floor(ms / 1000);
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export function LifecycleChip({ event, size = 'sm' }: { event: Hackathon; size?: 'sm' | 'md' }) {
  const status = (event.effectiveStatus ?? event.status) as HackathonStatus;
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.DRAFT;
  const Icon = style.icon;
  const padding = size === 'md' ? 'px-2.5 py-1 text-[11px]' : 'px-2 py-0.5 text-[10px]';
  const iconSize = size === 'md' ? 'size-3.5' : 'size-3';
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-md border font-bold tracking-[0.15em] uppercase', padding, style.cls)}>
      <Icon className={iconSize} />
      {style.label}
    </span>
  );
}

export function CountdownPill({ event, prefix }: { event: Hackathon; prefix?: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (!event.countdownTo) return null;
  const target = new Date(event.countdownTo).getTime();
  const ms = target - now;
  if (ms <= 0) return null;
  const label = event.countdownLabel ?? 'closes';
  const urgent = ms < 60 * 60 * 1000;
  return (
    <span className={cn(
      'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold tracking-wider uppercase tabular',
      urgent
        ? 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
        : 'border-border bg-card text-muted-foreground',
    )}>
      <Clock className="size-3" />
      {prefix ?? label} in <span className="text-foreground">{formatCountdown(ms)}</span>
    </span>
  );
}
