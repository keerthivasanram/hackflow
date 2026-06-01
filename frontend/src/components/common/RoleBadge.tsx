import { cn } from '@/lib/utils';
import type { Role } from '@/lib/types';

const ROLE_CONFIG: Record<Role, { label: string; className: string }> = {
  PARTICIPANT: { label: 'Participant', className: 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30' },
  ORGANIZER:   { label: 'Organizer',   className: 'bg-purple-500/10 text-purple-300 border-purple-500/30' },
  JUDGE:       { label: 'Judge',       className: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
  ADMIN:       { label: 'Admin',       className: 'bg-red-500/10 text-red-300 border-red-500/30' },
};

interface RoleBadgeProps {
  role: Role;
  className?: string;
}

export function RoleBadge({ role, className }: RoleBadgeProps) {
  const config = ROLE_CONFIG[role];
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider',
        config.className,
        className,
      )}
    >
      {config.label}
    </span>
  );
}
