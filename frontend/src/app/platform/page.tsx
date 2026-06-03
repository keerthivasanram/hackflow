'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Inbox, ShieldAlert, Building2, CalendarDays, ArrowRight, ServerCog,
  Activity as ActivityIcon, Cpu, HardDrive, AlertTriangle,
} from 'lucide-react';
import { LiveStatStrip } from '@/components/platform/LiveStatStrip';
import { ActivityFeed } from '@/components/platform/ActivityFeed';
import { getActivityFeed, getLiveStats, getSystemHealth } from '@/lib/services/platform.service';
import { getPlatformStats } from '@/lib/services/org.service';
import { cn } from '@/lib/utils';
import type { ActivityItem, LiveStats, SystemHealth, PlatformStats } from '@/lib/types';

function AlertTile({ icon: Icon, count, label, href, tone }: { icon: React.ElementType; count: number; label: string; href: string; tone: 'amber' | 'red' | 'emerald' }) {
  const cls = {
    amber: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
    red: 'border-red-500/30 bg-red-500/10 text-red-300',
    emerald: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  }[tone];
  return (
    <Link href={href} className={cn('flex items-center justify-between rounded-xl border p-4 card-hover', cls)}>
      <div className="flex items-center gap-3">
        <Icon className="size-5" />
        <div>
          <p className="text-2xl font-extrabold tabular-nums leading-none">{count}</p>
          <p className="mono-label-sm mt-1 opacity-80">{label}</p>
        </div>
      </div>
      <ArrowRight className="size-4 opacity-60" />
    </Link>
  );
}

function HealthRow({ icon: Icon, label, value, ok }: { icon: React.ElementType; label: string; value: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between py-2">
      <span className="flex items-center gap-2 text-sm text-muted-foreground"><Icon className="size-4 text-muted-foreground" />{label}</span>
      <span className={cn('text-sm font-semibold tabular-nums', ok ? 'text-emerald-300' : 'text-amber-300')}>{value}</span>
    </div>
  );
}

export default function PlatformOverview() {
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [live, setLive] = useState<LiveStats | null>(null);
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [feed, setFeed] = useState<ActivityItem[]>([]);

  useEffect(() => {
    getPlatformStats().then(setStats);
    let on = true;
    const tick = () => {
      getLiveStats().then((s) => on && setLive(s));
      getSystemHealth().then((h) => on && setHealth(h));
      getActivityFeed().then((f) => on && setFeed(f));
    };
    tick();
    const id = setInterval(tick, 5000);
    return () => { on = false; clearInterval(id); };
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// COMMAND CENTER</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Platform Overview</h1>
        <p className="mt-1 text-sm text-slate-400">Realtime operational view across every organization on HackFlow.</p>
      </div>

      {/* Live pulse strip */}
      <LiveStatStrip />

      {/* Action alerts */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AlertTile icon={Inbox} count={live?.pendingApprovals ?? 0} label="Pending Approvals" href="/platform/approvals" tone="amber" />
        <AlertTile icon={ShieldAlert} count={live?.openFlags ?? 0} label="Open Flags" href="/platform/moderation" tone="red" />
        <AlertTile icon={Building2} count={stats?.totalOrganizations ?? 0} label="Organizations" href="/platform/organizations" tone="emerald" />
        <AlertTile icon={CalendarDays} count={stats?.totalEvents ?? 0} label="Total Events" href="/platform/events" tone="emerald" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Activity feed preview */}
        <section className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ActivityIcon className="size-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-foreground">Live Activity</h2>
              <span className="flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5">
                <span className="size-1.5 rounded-full bg-emerald-400 pulse-emerald" />
                <span className="mono-label-sm text-emerald-300">LIVE</span>
              </span>
            </div>
            <Link href="/platform/activity" className="mono-label-sm text-muted-foreground hover:text-emerald-300">VIEW ALL →</Link>
          </div>
          {feed.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Waiting for activity…</p>
          ) : (
            <ActivityFeed items={feed} max={8} />
          )}
        </section>

        {/* System health summary */}
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ServerCog className="size-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-foreground">System Health</h2>
            </div>
            <Link href="/platform/system" className="mono-label-sm text-muted-foreground hover:text-emerald-300">DETAILS →</Link>
          </div>
          <div className="divide-y divide-border">
            <HealthRow icon={Cpu} label="API Uptime" value={health ? `${health.apiUptime.toFixed(2)}%` : '—'} ok={(health?.apiUptime ?? 100) >= 99.5} />
            <HealthRow icon={HardDrive} label="Storage Used" value={health ? `${health.storageUsedPct}%` : '—'} ok={(health?.storageUsedPct ?? 0) < 80} />
            <HealthRow icon={AlertTriangle} label="API Errors / min" value={health ? `${health.apiErrorsPerMin}` : '—'} ok={(health?.apiErrorsPerMin ?? 0) < 10} />
            <HealthRow icon={ActivityIcon} label="Realtime Conns" value={health ? health.realtimeConnections.toLocaleString() : '—'} ok />
            <HealthRow icon={ServerCog} label="Queue Depth" value={health ? `${health.queueDepth}` : '—'} ok={(health?.queueDepth ?? 0) < 50} />
            <HealthRow icon={Cpu} label="DB Latency" value={health ? `${health.dbLatencyMs} ms` : '—'} ok={(health?.dbLatencyMs ?? 0) < 60} />
          </div>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
            <span className="size-2 rounded-full bg-emerald-400 pulse-emerald" />
            <span className="mono-label-sm text-emerald-300">ALL SYSTEMS OPERATIONAL</span>
          </div>
        </section>
      </div>
    </div>
  );
}
