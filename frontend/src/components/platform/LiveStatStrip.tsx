'use client';

import { useState, useEffect } from 'react';
import { Users, CalendarDays, FileCode2, Gavel, Activity } from 'lucide-react';
import { getLiveStats } from '@/lib/services/platform.service';
import { cn } from '@/lib/utils';
import type { LiveStats } from '@/lib/types';

interface Cell {
  key: keyof LiveStats;
  label: string;
  icon: React.ElementType;
  suffix?: string;
}

const CELLS: Cell[] = [
  { key: 'onlineUsers', label: 'Online Users', icon: Users },
  { key: 'activeEvents', label: 'Active Events', icon: CalendarDays },
  { key: 'liveSubmissions', label: 'Live Submissions', icon: FileCode2 },
  { key: 'onlineJudges', label: 'Online Judges', icon: Gavel },
  { key: 'trafficRpm', label: 'Traffic', icon: Activity, suffix: ' rpm' },
];

/** Polling counter strip — the "pulse" of the platform. Refreshes every ~5s. */
export function LiveStatStrip() {
  const [stats, setStats] = useState<LiveStats | null>(null);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    let on = true;
    const tick = () =>
      getLiveStats().then((s) => {
        if (!on) return;
        setStats(s);
        setPulse(true);
        setTimeout(() => on && setPulse(false), 600);
      });
    tick();
    const id = setInterval(tick, 5000);
    return () => { on = false; clearInterval(id); };
  }, []);

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {CELLS.map(({ key, label, icon: Icon, suffix }) => (
        <div key={key} className="relative overflow-hidden rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between">
            <Icon className="size-4 text-emerald-400" />
            <span className={cn('size-1.5 rounded-full bg-emerald-400 transition-opacity', pulse ? 'opacity-100' : 'opacity-30')} />
          </div>
          <p className="mt-3 text-2xl font-extrabold tabular-nums leading-none text-foreground">
            {stats ? stats[key].toLocaleString() : '—'}{suffix ?? ''}
          </p>
          <p className="mono-label-sm mt-1.5 text-slate-500">{label}</p>
        </div>
      ))}
    </div>
  );
}
