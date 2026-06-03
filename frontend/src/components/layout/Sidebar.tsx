'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { usePermissions } from '@/hooks/usePermissions';
import {
  LayoutDashboard, Search, Users, Trophy, Plus,
  Star, BookOpen, Megaphone, Gavel, UserCog,
  LayoutGrid, Headphones, ClipboardCheck, LifeBuoy, UsersRound, Lock, ShieldCheck, BarChart3,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  /** Required permission key. Item hidden unless the user has it. Omit = visible to all. */
  permission?: string;
  /** Item visible if the user has ANY of these. */
  anyOf?: string[];
  /** Item HIDDEN if the user has ANY of these (e.g. hide participant features from admins). */
  hideIfAnyOf?: string[];
  exact?: boolean;
  group: 'main' | 'manage' | 'admin';
}

const GROUP_LABEL: Record<NavItem['group'], string | null> = {
  main: null,
  manage: 'Manage',
  admin: 'Administration',
};

/**
 * Single source of truth for sidebar navigation across ALL roles.
 * Each item declares its required permission — the same array renders for
 * every user, and permission filtering hides what they can't access.
 */
const NAV_ITEMS: NavItem[] = [
  // Main — visible to all authenticated users
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, exact: true, group: 'main' },
  { href: '/hackathon', label: 'Browse Events', icon: Search, group: 'main' },
  // My Team is a participant feature — hide from coordinators/HOD/staff.
  { href: '/team', label: 'My Team', icon: Users, permission: 'team:create', hideIfAnyOf: ['institution:manage_users', 'event:create'], group: 'main' },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy, group: 'main' },
  { href: '/support', label: 'Help & Support', icon: LifeBuoy, group: 'main' },

  // Manage — coordinators, staff, judges
  { href: '/hackathon/create', label: 'Create Event', icon: Plus, permission: 'event:create', group: 'manage' },
  { href: '/admin/registrations', label: 'Registrations', icon: ClipboardCheck, anyOf: ['team:approve_registration', 'team:bulk_actions'], group: 'manage' },
  { href: '/judge', label: 'Review Projects', icon: Star, permission: 'judge:evaluate', group: 'manage' },

  // Administration — HOD, Staff, Super Admin
  { href: '/admin', label: 'Overview', icon: LayoutGrid, exact: true, anyOf: ['institution:view_analytics', 'event:view_drafts', 'team:approve_registration', 'platform:view_telemetry'], group: 'admin' },
  { href: '/admin/users', label: 'Users', icon: Users, permission: 'institution:manage_users', group: 'admin' },
  { href: '/admin/roles', label: 'Roles & Permissions', icon: UserCog, permission: 'institution:assign_roles', group: 'admin' },
  // Cross-org event view — platform team only (HOD has event:edit_any too but
  // shouldn't see other orgs' events). Stage 6 reshape.
  { href: '/admin/hackathons', label: 'All Events (Platform)', icon: BookOpen, anyOf: ['platform:view_telemetry', 'platform:manage_institutions'], group: 'admin' },
  { href: '/admin/events', label: 'Org Events', icon: Lock, anyOf: ['event:create', 'event:edit_any', 'event:publish'], group: 'admin' },
  { href: '/admin/judges', label: 'Judges', icon: Gavel, permission: 'judge:assign_others', group: 'admin' },
  { href: '/admin/teams', label: 'Teams', icon: UsersRound, anyOf: ['team:approve_registration', 'institution:view_analytics'], group: 'admin' },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, permission: 'institution:view_analytics', group: 'admin' },
  { href: '/admin/announcements', label: 'Announcements', icon: Megaphone, anyOf: ['announcement:broadcast_institution', 'announcement:create'], group: 'admin' },
];

interface SidebarProps {
  onNavClick?: () => void;
}

export function Sidebar({ onNavClick }: SidebarProps) {
  const pathname = usePathname();
  const { can, canAny, institution, permissions } = usePermissions();
  // Any platform:* grant means this user is HackFlow platform team → show the Command Center jump.
  const isPlatform = permissions.some((p) => p.startsWith('platform:'));

  const visible = NAV_ITEMS.filter((item) => {
    if (item.hideIfAnyOf && canAny(item.hideIfAnyOf)) return false;
    if (item.permission) return can(item.permission);
    if (item.anyOf) return canAny(item.anyOf);
    return true;
  });

  const grouped = visible.reduce<Record<NavItem['group'], NavItem[]>>(
    (acc, item) => {
      (acc[item.group] ??= []).push(item);
      return acc;
    },
    { main: [], manage: [], admin: [] },
  );

  return (
    <div className="flex h-full flex-col">
      {/* Institution header (platform team has no single org) */}
      <div className="px-3 py-3 border-b border-border">
        <p className="mono-label-sm text-subtle mb-1">{isPlatform ? 'Platform' : 'Institution'}</p>
        <p className="text-[13px] font-semibold text-foreground truncate leading-tight">
          {institution?.name ?? (isPlatform ? 'HackFlow Platform' : 'HackFlow')}
        </p>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
        {isPlatform && (
          <Link
            href="/platform"
            onClick={onNavClick}
            className={cn(
              'flex items-center gap-2.5 rounded-md border px-2.5 py-[7px] text-[13px] font-semibold transition-colors',
              pathname.startsWith('/platform')
                ? 'border-primary/40 bg-primary/10 text-primary'
                : 'border-primary/30 bg-primary/5 text-primary hover:bg-primary/10',
            )}
          >
            <ShieldCheck className="size-[15px] flex-shrink-0" />
            Command Center
          </Link>
        )}
        {(['main', 'manage', 'admin'] as const).map((group) => {
          const items = grouped[group];
          if (items.length === 0) return null;
          const label = GROUP_LABEL[group];
          return (
            <div key={group} className="space-y-0.5">
              {label && (
                <p className="px-2 pb-1 mono-label-sm text-subtle">{label}</p>
              )}
              {items.map((item) => {
                const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavClick}
                    className={cn(
                      'flex items-center gap-2.5 rounded-md px-2.5 py-[7px] text-[13px] font-medium transition-colors',
                      active
                        ? 'bg-accent text-accent-foreground'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <item.icon className={cn('size-[15px] flex-shrink-0',
                      active ? 'text-accent-foreground' : 'text-subtle')} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Support link */}
      <div className="px-3 py-3 border-t border-border mt-auto">
        <a
          href="mailto:support@hackflow.io"
          className="flex items-center gap-2 text-[12px] text-subtle hover:text-foreground transition-colors"
        >
          <Headphones className="size-3.5 flex-shrink-0" />
          Support
        </a>
      </div>
    </div>
  );
}
