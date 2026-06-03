'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Zap, Menu, X, User, Settings as SettingsIcon, LogOut, ShieldCheck, LayoutGrid, ChevronDown, Award } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown';

/**
 * Unified browse topbar — public marketing nav AND signed-in participant nav.
 * Replaces the sidebar shell for participants. Org admins keep their AppShell sidebar;
 * platform-team uses PlatformShell. This component drives the BrowseShell.
 */

const UNAUTH_LINKS = [
  { href: '/#how-it-works', label: 'How it works' },
  { href: '/#types',        label: 'Events' },
  { href: '/#leaderboard',  label: 'Leaderboard' },
  { href: '/request-organization', label: 'Host event' },
];

const AUTH_LINKS = [
  { href: '/hackathon',  label: 'Browse Events' },
  { href: '/leaderboard', label: 'Leaderboards' },
  { href: '/team',       label: 'My Team' },
  { href: '/support',    label: 'Help' },
];

const ADMIN_PERMS = [
  'institution:manage_users',
  'institution:view_analytics',
  'event:edit_any',
  'team:approve_registration',
];

export function Navbar() {
  const pathname = usePathname();
  const { user, isAuthenticated } = useAuthStore();
  const { logout } = useAuth();
  const { permissions } = usePermissions();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isPlatform = permissions.some((p) => p.startsWith('platform:'));
  const isAdmin = permissions.some((p) => ADMIN_PERMS.includes(p));

  const navLinks = isAuthenticated ? AUTH_LINKS : UNAUTH_LINKS;

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-10">
        {/* Logo */}
        <Link href={isAuthenticated ? '/hackathon' : '/'} className="flex items-center gap-2.5 font-bold text-foreground flex-shrink-0">
          <div className="flex size-7 items-center justify-center rounded-md gradient-electric shadow-card">
            <Zap className="size-4 text-white" />
          </div>
          <span className="tracking-tight">HackFlow</span>
        </Link>

        {/* Primary nav (desktop) */}
        <nav className="hidden flex-1 items-center gap-7 md:flex">
          {navLinks.map((link) => {
            const active = pathname === link.href || (link.href !== '/' && pathname.startsWith(link.href));
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'text-sm font-medium transition-colors',
                  active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right cluster (desktop) */}
        <div className="hidden items-center gap-2 md:flex flex-shrink-0">
          <ThemeToggle />
          {isAuthenticated && user ? (
            <>
              <NotificationDropdown />
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted transition-colors focus:outline-none">
                    <AvatarWithFallback name={user.name} avatarUrl={user.avatarUrl} size="sm" />
                    <span className="hidden lg:block text-sm font-medium text-foreground">{user.name.split(' ')[0]}</span>
                    <ChevronDown className="size-3.5 text-muted-foreground hidden lg:block" />
                  </button>
                </DropdownMenu.Trigger>
                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    className="z-50 min-w-52 rounded-lg border border-border bg-popover p-1 shadow-dropdown focus:outline-none"
                    sideOffset={8}
                    align="end"
                  >
                    <div className="px-3 py-2 border-b border-border mb-1">
                      <p className="text-sm font-medium text-foreground">{user.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                    </div>

                    {isPlatform && (
                      <DropdownMenu.Item asChild>
                        <Link href="/platform" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 cursor-pointer focus:outline-none focus:bg-primary/10">
                          <ShieldCheck className="size-4" /> Command Center
                        </Link>
                      </DropdownMenu.Item>
                    )}
                    {isAdmin && (
                      <DropdownMenu.Item asChild>
                        <Link href="/admin" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted cursor-pointer focus:outline-none focus:bg-muted">
                          <LayoutGrid className="size-4 text-muted-foreground" /> Org admin
                        </Link>
                      </DropdownMenu.Item>
                    )}
                    {(isPlatform || isAdmin) && <DropdownMenu.Separator className="my-1 border-t border-border" />}

                    <DropdownMenu.Item asChild>
                      <Link href={`/profile/${user.id}`} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted cursor-pointer focus:outline-none focus:bg-muted">
                        <User className="size-4 text-muted-foreground" /> Profile
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <Link href="/certificates" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted cursor-pointer focus:outline-none focus:bg-muted">
                        <Award className="size-4 text-muted-foreground" /> My certificates
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Item asChild>
                      <Link href="/settings" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted cursor-pointer focus:outline-none focus:bg-muted">
                        <SettingsIcon className="size-4 text-muted-foreground" /> Settings
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Separator className="my-1 border-t border-border" />
                    <DropdownMenu.Item asChild>
                      <button onClick={logout} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-500/10 cursor-pointer focus:outline-none focus:bg-red-500/10">
                        <LogOut className="size-4" /> Sign out
                      </button>
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="rounded-lg btn-electric px-4 py-2 text-sm font-bold active:scale-[0.98]"
              >
                Enter the arena
              </Link>
            </>
          )}
        </div>

        {/* Mobile controls */}
        <div className="flex items-center gap-1 md:hidden">
          <ThemeToggle />
          {isAuthenticated && <NotificationDropdown />}
          <button
            className="flex size-9 items-center justify-center rounded-md hover:bg-muted transition-colors"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="border-t border-border bg-background px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
                onClick={() => setMobileOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <hr className="my-2 border-border" />
            {isAuthenticated && user ? (
              <>
                {isPlatform && (
                  <Link href="/platform" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10" onClick={() => setMobileOpen(false)}>
                    <ShieldCheck className="size-4" /> Command Center
                  </Link>
                )}
                {isAdmin && (
                  <Link href="/admin" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted" onClick={() => setMobileOpen(false)}>
                    <LayoutGrid className="size-4 text-muted-foreground" /> Org admin
                  </Link>
                )}
                <Link href={`/profile/${user.id}`} className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted" onClick={() => setMobileOpen(false)}>
                  <User className="size-4 text-muted-foreground" /> Profile
                </Link>
                <Link href="/settings" className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-foreground hover:bg-muted" onClick={() => setMobileOpen(false)}>
                  <SettingsIcon className="size-4 text-muted-foreground" /> Settings
                </Link>
                <button onClick={() => { setMobileOpen(false); logout(); }} className="flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-500/10">
                  <LogOut className="size-4" /> Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="rounded-md px-3 py-2 text-sm font-medium text-foreground" onClick={() => setMobileOpen(false)}>Sign in</Link>
                <Link href="/register" className="w-full rounded-md btn-electric px-4 py-2 text-center text-sm font-bold" onClick={() => setMobileOpen(false)}>Enter the arena</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
