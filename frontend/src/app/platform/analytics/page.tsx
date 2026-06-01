'use client';

import { useState, useEffect } from 'react';
import { BarChart3, Loader2, CalendarDays, Building2, TrendingUp, Globe2 } from 'lucide-react';
import { MiniBars, TrendBars } from '@/components/platform/MiniBars';
import { getPlatformAnalytics } from '@/lib/services/platform.service';
import type { PlatformAnalytics } from '@/lib/types';

export default function AnalyticsPage() {
  const [data, setData] = useState<PlatformAnalytics | null>(null);

  useEffect(() => { getPlatformAnalytics().then(setData); }, []);

  if (!data) {
    return (
      <div className="flex justify-center py-24"><Loader2 className="size-5 animate-spin text-slate-500" /></div>
    );
  }

  const totalParticipants = data.participationGrowth.at(-1)?.value ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// MONITOR</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Analytics</h1>
        <p className="mt-1 text-sm text-slate-400">Platform-wide growth, category mix, and geographic distribution.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: CalendarDays, label: 'Total Events', value: data.totalEvents },
          { icon: Building2, label: 'Active Colleges', value: data.activeColleges },
          { icon: TrendingUp, label: 'Monthly Participants', value: totalParticipants.toLocaleString() },
          { icon: Globe2, label: 'Regions', value: data.geoSplit.length },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-xl border border-border bg-card p-4">
            <Icon className="size-4 text-emerald-400" />
            <p className="mt-3 text-2xl font-extrabold tabular-nums leading-none text-foreground">{value}</p>
            <p className="mono-label-sm mt-1.5 text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="size-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-foreground">Participation Growth</h2>
          </div>
          <TrendBars data={data.participationGrowth} />
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="size-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-foreground">Popular Categories</h2>
          </div>
          <MiniBars data={data.popularCategories} accent="emerald" />
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Globe2 className="size-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-foreground">Geographic Split</h2>
          </div>
          <MiniBars data={data.geoSplit} accent="blue" unit="%" />
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="size-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-foreground">Category Distribution</h2>
          </div>
          <TrendBars data={data.popularCategories} accent="amber" />
        </section>
      </div>
    </div>
  );
}
