'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/hooks/usePermissions';
import {
  LayoutGrid, Building2, CalendarDays, Inbox, Activity, ShieldAlert,
  BarChart3, Megaphone, LifeBuoy, ServerCog, ScrollText, SlidersHorizontal,
  Zap, ChevronLeft, Library, KeyRound,
} from 'lucide-react';

interface PlatformNavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  permission?: string;
  anyOf?: string[];
  exact?: boolean;
  group: 'monitor' | 'govern' | 'ops';
}

const GROUP_LABEL: Record<PlatformNavItem['group'], string> = {
  monitor: 'Monitor',
  govern: 'Governance',
  ops: 'Operations',
};

const NAV: PlatformNavItem[] = [
  { href: '/platform', label: 'Overview', icon: LayoutGrid, exact: true, group: 'monitor' },
  { href: '/platform/activity', label: 'Live Activity', icon: Activity, permission: 'platform:view_live', group: 'monitor' },
  { href: '/platform/system', label: 'System Health', icon: ServerCog, permission: 'platform:view_telemetry', group: 'monitor' },
  { href: '/platform/analytics', label: 'Analytics', icon: BarChart3, permission: 'platform:view_analytics', group: 'monitor' },

  { href: '/platform/organizations', label: 'Organizations', icon: Building2, permission: 'platform:manage_institutions', group: 'govern' },
  { href: '/platform/events', label: 'Events', icon: CalendarDays, anyOf: ['platform:review_events', 'platform:view_telemetry'], group: 'govern' },
  { href: '/platform/approvals', label: 'Approvals', icon: Inbox, anyOf: ['platform:review_org_requests', 'platform:review_events'], group: 'govern' },
  { href: '/platform/moderation', label: 'Moderation', icon: ShieldAlert, permission: 'platform:moderate', group: 'govern' },
  { href: '/platform/question-bank', label: 'Question Bank', icon: Library, anyOf: ['platform:manage_question_bank', 'platform:manage_institutions'], group: 'govern' },
  { href: '/platform/roles', label: 'Org Roles', icon: KeyRound, permission: 'platform:manage_institutions', group: 'govern' },

  { href: '/platform/notifications', label: 'Notifications', icon: Megaphone, permission: 'platform:send_broadcasts', group: 'ops' },
  { href: '/platform/support', label: 'Support', icon: LifeBuoy, permission: 'platform:manage_support', group: 'ops' },
  { href: '/platform/audit', label: 'Audit Logs', icon: ScrollText, permission: 'platform:view_audit', group: 'ops' },
  { href: '/platform/settings', label: 'Settings & Flags', icon: SlidersHorizontal, permission: 'platform:manage_flags', group: 'ops' },
];

export function PlatformSidebar({ onNavClick }: { onNavClick?: () => void }) {
  const pathname = usePathname();
  const { can, canAny, role } = usePermissions();

  const visible = NAV.filter((i) => {
    if (i.permission) return can(i.permission);
    if (i.anyOf) return canAny(i.anyOf);
    return true;
  });
  const grouped = visible.reduce<Record<PlatformNavItem['group'], PlatformNavItem[]>>(
    (acc, i) => { (acc[i.group] ??= []).push(i); return acc; },
    { monitor: [], govern: [], ops: [] },
  );

  return (
    <div className="flex h-full flex-col app-sidebar">
      {/* Brand */}
      <div className="flex h-16 items-center gap-2.5 px-5 border-b border-border flex-shrink-0">
        <div className="flex size-7 items-center justify-center rounded-md bg-brand glow-cyan">
          <Zap className="size-4 text-white" />
        </div>
        <div className="leading-tight">
          <span className="text-sm font-bold tracking-tight text-foreground">HackFlow</span>
          <span className="ml-1.5 mono-label-sm text-primary">OPS</span>
        </div>
      </div>

      <div className="px-4 py-3 border-b border-border">
        <p className="mono-label-sm text-muted-foreground">Logged in as</p>
        <p className="text-sm font-medium text-primary mt-0.5">{role?.name ?? 'Platform'}</p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {(['monitor', 'govern', 'ops'] as const).map((g) => {
          const items = grouped[g];
          if (items.length === 0) return null;
          return (
            <div key={g} className="space-y-0.5">
              <p className="px-3 pb-1.5 mono-label-sm text-subtle">{GROUP_LABEL[g]}</p>
              {items.map((item) => {
                const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link key={item.href} href={item.href} onClick={onNavClick}
                    className={cn('relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all',
                      active ? 'bg-brand-soft text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}>
                    {active && <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r-full bg-primary" />}
                    <item.icon className={cn('size-4 flex-shrink-0', active && 'text-primary')} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Footer: system status + back to org */}
      <div className="p-3 mt-auto space-y-2 border-t border-border">
        <div className="flex items-center gap-2 rounded-lg border border-green-500/20 bg-green-500/5 px-3 py-2">
          <span className="size-2 rounded-full bg-green-500 pulse-emerald" />
          <span className="mono-label-sm text-green-700 dark:text-green-300">SYSTEM: OPERATIONAL</span>
        </div>
        <Link href="/dashboard" className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
          <ChevronLeft className="size-3.5" /> Exit to org dashboard
        </Link>
      </div>
    </div>
  );
}
