'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LogOut, User, Settings, ChevronDown, Search, ShieldCheck } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { usePermissions } from '@/hooks/usePermissions';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { RoleBadge } from '@/components/common/RoleBadge';
import { NotificationDropdown } from '@/components/notifications/NotificationDropdown';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export function Topbar() {
  const { user, logout } = useAuth();
  const { permissions } = usePermissions();
  const isPlatform = permissions.some((p) => p.startsWith('platform:'));
  const router = useRouter();
  const [query, setQuery] = useState('');

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/hackathon?search=${encodeURIComponent(q)}` : '/hackathon');
  }

  return (
    <header className="flex h-16 items-center justify-between bg-transparent px-4 lg:px-8">
      <form onSubmit={submitSearch} className="flex-1 max-w-md hidden sm:block">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search events..."
            aria-label="Search events"
            className="w-full rounded-lg border border-border bg-input py-2 pl-9 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
          />
        </div>
      </form>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <NotificationDropdown />

        {user && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted transition-colors focus:outline-none">
                <AvatarWithFallback name={user.name} avatarUrl={user.avatarUrl} size="sm" />
                <div className="hidden lg:block text-left">
                  <p className="text-sm font-medium text-foreground leading-none">{user.name}</p>
                  {user.roleRef?.name ? (
                    <span className="inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider mt-0.5 scale-90 origin-left bg-purple-500/10 text-purple-300 border-purple-500/30">
                      {user.roleRef.name}
                    </span>
                  ) : (
                    <RoleBadge role={user.role} className="mt-0.5 scale-90 origin-left" />
                  )}
                </div>
                <ChevronDown className="size-3.5 text-muted-foreground hidden lg:block" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                className="z-50 min-w-48 rounded-lg border border-border bg-card p-1 shadow-dropdown focus:outline-none"
                sideOffset={8}
                align="end"
              >
                <div className="px-3 py-2 border-b border-border mb-1">
                  <p className="text-sm font-medium text-foreground">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                {isPlatform && (
                  <>
                    <DropdownMenu.Item asChild>
                      <Link href="/platform" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-primary hover:bg-primary/10 cursor-pointer focus:outline-none focus:bg-primary/10">
                        <ShieldCheck className="size-4" />
                        Command Center
                      </Link>
                    </DropdownMenu.Item>
                    <DropdownMenu.Separator className="my-1 border-t border-border" />
                  </>
                )}
                <DropdownMenu.Item asChild>
                  <Link href={`/profile/${user.id}`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted cursor-pointer focus:outline-none focus:bg-muted">
                    <User className="size-4 text-muted-foreground" />
                    Profile
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Item asChild>
                  <Link href="/settings" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted cursor-pointer focus:outline-none focus:bg-muted">
                    <Settings className="size-4 text-muted-foreground" />
                    Settings
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 border-t border-border" />
                <DropdownMenu.Item asChild>
                  <button
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 cursor-pointer focus:outline-none focus:bg-red-500/10"
                  >
                    <LogOut className="size-4" />
                    Sign out
                  </button>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        )}
      </div>
    </header>
  );
}
