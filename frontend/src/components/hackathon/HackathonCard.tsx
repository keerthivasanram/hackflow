import Link from 'next/link';
import {
  Calendar, Users, Trophy, Clock, Shield, ShieldCheck, ListChecks, Mic, Sparkles, Gamepad2, CalendarDays, Lock,
  type LucideIcon,
} from 'lucide-react';
import { cn, formatDate, timeUntil, isDeadlinePassed } from '@/lib/utils';
import { StatusBadge } from '@/components/common/StatusBadge';
import { getEventType, type AccentKey } from '@/lib/event-engine/registry';
import type { Hackathon } from '@/lib/types';

// Registry icon name → component.
const ICONS: Record<string, LucideIcon> = {
  Trophy, Shield, ShieldCheck, ListChecks, Sparkles, Gamepad2, Mic, CalendarDays,
};

// Accent → badge + banner classes (presentation only; the type→accent mapping
// lives in the registry, so there is no per-type branching here).
const ACCENT_BADGE: Record<AccentKey, string> = {
  emerald: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  red: 'bg-red-500/10 text-red-300 border-red-500/30',
  blue: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
  purple: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
  amber: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  pink: 'bg-pink-500/10 text-pink-300 border-pink-500/30',
  cyan: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30',
};

const ACCENT_BANNER: Record<AccentKey, string> = {
  emerald: 'from-emerald-600 via-teal-600 to-cyan-700',
  red: 'from-red-700 via-rose-700 to-orange-700',
  blue: 'from-blue-600 via-cyan-600 to-cyan-700',
  purple: 'from-purple-600 to-fuchsia-700',
  amber: 'from-amber-600 via-orange-600 to-red-700',
  pink: 'from-pink-600 to-fuchsia-700',
  cyan: 'from-cyan-600 via-sky-600 to-blue-700',
};

interface HackathonCardProps {
  hackathon: Hackathon;
  className?: string;
}

export function HackathonCard({ hackathon, className }: HackathonCardProps) {
  const deadlinePassed = isDeadlinePassed(hackathon.submissionDeadline);
  const isActive = hackathon.status === 'ACTIVE';
  const eventType = getEventType(hackathon.typeKey ?? hackathon.type);
  const bannerCls = ACCENT_BANNER[eventType.accent];
  const TypeIcon = ICONS[eventType.icon] ?? Trophy;

  return (
    <Link href={`/hackathon/${hackathon.id}`} className={cn('group block', className)}>
      <div className="rounded-2xl border border-border bg-card overflow-hidden card-hover">
        {/* Banner — gradient varies by event type */}
        <div className={cn('relative h-36 bg-gradient-to-br overflow-hidden', bannerCls)}>
          {hackathon.bannerUrl ? (
            <img src={hackathon.bannerUrl} alt={hackathon.title} className="absolute inset-0 w-full h-full object-cover opacity-80" />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center opacity-20">
              <Trophy className="size-20 text-white" />
            </div>
          )}
          {/* Subtle scanline overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />

          <div className="absolute top-3 left-3 flex items-center gap-1.5 flex-wrap">
            <StatusBadge status={hackathon.status} size="sm" />
            <span className={cn('inline-flex items-center gap-1 rounded-md border bg-black/30 backdrop-blur px-2 py-0.5 mono-label-sm', ACCENT_BADGE[eventType.accent])}>
              <TypeIcon className="size-3" /> {eventType.name}
            </span>
            {hackathon.accessMode && hackathon.accessMode !== 'PUBLIC' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-600/40 bg-black/30 backdrop-blur px-2 py-0.5 mono-label-sm text-slate-300">
                <Lock className="size-3" />
                {hackathon.accessMode === 'INVITE_LINK' ? 'Invite' : 'Org Only'}
              </span>
            )}
          </div>

          {hackathon.prizePool && (
            <div className="absolute bottom-3 right-3 flex items-center gap-1 rounded-md bg-black/50 backdrop-blur px-2.5 py-1 mono-label-sm text-amber-300 border border-amber-500/30">
              <Trophy className="size-3" />
              {hackathon.prizePool}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-5">
          {hackathon.theme && (
            <span className="mono-label-sm text-primary">{hackathon.theme}</span>
          )}
          <h3 className="mt-1 text-base font-bold text-foreground leading-snug group-hover:text-primary transition-colors line-clamp-2">
            {hackathon.title}
          </h3>

          <div className="mt-4 space-y-2">
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="size-3.5 flex-shrink-0 text-muted-foreground" />
              <span className="font-mono">{formatDate(hackathon.startDate)} → {formatDate(hackathon.endDate)}</span>
            </div>
            {hackathon.teamCount !== undefined && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Users className="size-3.5 flex-shrink-0 text-muted-foreground" />
                <span>{hackathon.teamCount} teams registered</span>
              </div>
            )}
            {isActive && !deadlinePassed && (
              <div className="flex items-center gap-2 text-xs text-amber-300">
                <Clock className="size-3.5 flex-shrink-0" />
                <span className="font-mono">{timeUntil(hackathon.submissionDeadline)} until deadline</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
