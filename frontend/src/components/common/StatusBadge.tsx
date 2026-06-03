import { cn } from '@/lib/utils';
import type { HackathonStatus } from '@/lib/types';

const STATUS_CONFIG: Record<HackathonStatus, { label: string; className: string; dotClass: string; live?: boolean }> = {
  DRAFT:          { label: 'Draft',          className: 'bg-muted text-muted-foreground border-border',         dotClass: 'bg-muted-foreground' },
  PENDING_REVIEW: { label: 'In Review',      className: 'bg-amber-500/10 text-amber-300 border-amber-500/30',   dotClass: 'bg-amber-400' },
  PUBLISHED:      { label: 'Published',      className: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30',      dotClass: 'bg-cyan-400' },
  UPCOMING:       { label: 'Upcoming',       className: 'bg-sky-500/10 text-sky-300 border-sky-500/30',        dotClass: 'bg-sky-400' },
  ACTIVE:         { label: 'Active',         className: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30', dotClass: 'bg-emerald-400', live: true },
  JUDGING:        { label: 'Judging',        className: 'bg-amber-500/10 text-amber-300 border-amber-500/30',   dotClass: 'bg-amber-400' },
  COMPLETED:      { label: 'Completed',      className: 'bg-purple-500/10 text-purple-300 border-purple-500/30', dotClass: 'bg-purple-400' },
  REJECTED:       { label: 'Rejected',       className: 'bg-red-500/10 text-red-300 border-red-500/30',         dotClass: 'bg-red-400' },
  ARCHIVED:       { label: 'Archived',       className: 'bg-muted/50 text-muted-foreground border-border',     dotClass: 'bg-muted-foreground' },
};

interface StatusBadgeProps {
  status: HackathonStatus;
  size?: 'sm' | 'md';
  className?: string;
}

export function StatusBadge({ status, size = 'md', className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border font-mono uppercase tracking-wider',
        size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]',
        config.className,
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', config.dotClass, config.live && 'pulse-emerald')} />
      {config.label}
    </span>
  );
}
