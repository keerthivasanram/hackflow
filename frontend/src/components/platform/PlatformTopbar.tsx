'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { LogOut, User, ChevronDown, Users, CalendarDays, ShieldAlert } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { getLiveStats } from '@/lib/services/platform.service';
import type { LiveStats } from '@/lib/types';

function Stat({ icon: Icon, value, label, alert }: { icon: React.ElementType; value: number | string; label: string; alert?: boolean }) {
  return (
    <div className={`hidden md:flex items-center gap-1.5 rounded-md border px-2.5 py-1 ${alert ? 'border-amber-500/40 bg-amber-500/10' : 'border-border bg-card'}`}>
      <Icon className={`size-3.5 ${alert ? 'text-amber-400' : 'text-muted-foreground'}`} />
      <span className={`text-sm font-bold tabular-nums ${alert ? 'text-amber-300' : 'text-foreground'}`}>{value}</span>
      <span className="mono-label-sm text-muted-foreground">{label}</span>
    </div>
  );
}

export function PlatformTopbar() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState<LiveStats | null>(null);

  useEffect(() => {
    let on = true;
    const tick = () => getLiveStats().then((s) => on && setStats(s));
    tick();
    const id = setInterval(tick, 5000);
    return () => { on = false; clearInterval(id); };
  }, []);

  return (
    <header className="flex h-16 items-center justify-between gap-4 border-b app-header backdrop-blur px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <span className="flex items-center gap-1.5 rounded-md border border-green-500/30 bg-green-500/10 px-2 py-1">
          <span className="size-1.5 rounded-full bg-green-500 pulse-emerald" />
          <span className="mono-label-sm text-green-700 dark:text-green-300">LIVE</span>
        </span>
        <Stat icon={Users} value={stats?.onlineUsers ?? '—'} label="ONLINE" />
        <Stat icon={CalendarDays} value={stats?.activeEvents ?? '—'} label="EVENTS" />
        <Stat icon={ShieldAlert} value={stats?.openFlags ?? 0} label="FLAGS" alert={(stats?.openFlags ?? 0) > 0} />
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        {user && (
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted transition-colors focus:outline-none">
                <AvatarWithFallback name={user.name} avatarUrl={user.avatarUrl} size="sm" />
                <div className="hidden lg:block text-left">
                  <p className="text-sm font-medium text-foreground leading-none">{user.name}</p>
                  <p className="mono-label-sm text-emerald-400 mt-0.5">{user.roleRef?.name ?? 'Platform'}</p>
                </div>
                <ChevronDown className="size-3.5 text-muted-foreground hidden lg:block" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content className="z-50 min-w-48 rounded-xl border border-border bg-card p-1 shadow-lg focus:outline-none" sideOffset={8} align="end">
                <div className="px-3 py-2 border-b border-border mb-1">
                  <p className="text-sm font-medium text-foreground">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.email}</p>
                </div>
                <DropdownMenu.Item asChild>
                  <Link href={`/profile/${user.id}`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-foreground hover:bg-muted cursor-pointer focus:outline-none focus:bg-muted">
                    <User className="size-4 text-muted-foreground" /> Profile
                  </Link>
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 border-t border-border" />
                <DropdownMenu.Item asChild>
                  <button onClick={logout} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 cursor-pointer focus:outline-none focus:bg-red-500/10">
                    <LogOut className="size-4" /> Sign out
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
