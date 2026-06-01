'use client';

import {
  CalendarPlus, Flag, TrendingUp, Users, Scale, Inbox, Rocket, Trophy,
} from 'lucide-react';
import { cn, timeAgo } from '@/lib/utils';
import type { ActivityItem, ActivityKind } from '@/lib/types';

const ICON: Record<ActivityKind, React.ElementType> = {
  EVENT_CREATED: CalendarPlus,
  FLAGGED_SUBMISSION: Flag,
  REGISTRATION_SPIKE: TrendingUp,
  SUSPICIOUS_TEAM: Users,
  JUDGE_CONFLICT: Scale,
  ORG_REQUEST: Inbox,
  EVENT_PUBLISHED: Rocket,
  FLAG_SOLVED: Trophy,
};

const SEVERITY: Record<ActivityItem['severity'], string> = {
  info: 'text-emerald-400 bg-emerald-500/10',
  warning: 'text-amber-400 bg-amber-500/10',
  critical: 'text-red-400 bg-red-500/10',
};

const DOT: Record<ActivityItem['severity'], string> = {
  info: 'bg-emerald-400',
  warning: 'bg-amber-400',
  critical: 'bg-red-400',
};

export function ActivityFeed({ items, max }: { items: ActivityItem[]; max?: number }) {
  const rows = max ? items.slice(0, max) : items;
  return (
    <ul className="divide-y divide-border">
      {rows.map((it) => {
        const Icon = ICON[it.kind] ?? CalendarPlus;
        return (
          <li key={it.id} className="flex items-start gap-3 py-2.5 first:pt-0">
            <span className={cn('mt-0.5 flex size-7 flex-shrink-0 items-center justify-center rounded-lg', SEVERITY[it.severity])}>
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm leading-snug text-foreground">{it.text}</p>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                <span className={cn('size-1.5 rounded-full', DOT[it.severity])} />
                {it.org && <span>{it.org}</span>}
                <span className="text-slate-600">·</span>
                <span className="tabular-nums">{timeAgo(it.at)}</span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
