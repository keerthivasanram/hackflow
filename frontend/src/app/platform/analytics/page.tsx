'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3, Building2, CalendarDays, Users, Trophy, Award, Flag,
  Activity, ShieldAlert, Library, Loader2,
} from 'lucide-react';
import { CountUp } from '@/components/common/Counters';
import { getPlatformAnalyticsV2 } from '@/lib/services/platform.service';
import { cn } from '@/lib/utils';
import type { PlatformAnalyticsV2, Series } from '@/lib/types';

export default function AnalyticsPage() {
  const [data, setData] = useState<PlatformAnalyticsV2 | null>(null);

  useEffect(() => {
    getPlatformAnalyticsV2().then(setData).catch(() => setData(null));
  }, []);

  if (!data) {
    return <div className="flex justify-center py-24"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>;
  }

  const t = data.totals;
  const successRate = data.antiCheat.flagSuccessRate;
  const successCls = successRate >= 50 ? 'text-emerald-600' : successRate >= 20 ? 'text-amber-600' : 'text-red-600';

  return (
    <div className="space-y-5">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="absolute inset-0 mesh-hero opacity-60 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
            <BarChart3 className="size-3" /> Platform · Analytics
          </span>
          <h1 className="mt-3 text-display text-3xl sm:text-4xl text-foreground leading-[1.05]">
            All-platform <span className="text-gradient-electric">signal</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Real numbers from real data — events, participation, judging, anti-cheat, and bank health.
          </p>
        </div>
      </section>

      {/* Top-line counters */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
        <StatTile icon={CalendarDays} label="Events"        value={t.events} />
        <StatTile icon={Building2}    label="Orgs"          value={t.activeColleges} />
        <StatTile icon={Users}        label="Users"         value={t.users} />
        <StatTile icon={Trophy}       label="Submissions"   value={t.submissions} />
        <StatTile icon={Flag}         label="Solves"        value={t.solves} />
        <StatTile icon={Award}        label="Certificates"  value={t.certificatesIssued} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Events by status" hint="Lifecycle-aware">
          <SeriesBars series={data.eventStatusBreakdown} accent="primary" maxBars={9} />
        </Card>

        <Card title="Event creation" hint="Last 12 months">
          <TrendChart series={data.eventCreationTrend} />
        </Card>

        <Card title="User growth" hint="Monthly signups">
          <TrendChart series={data.userGrowthTrend} accent="violet" />
        </Card>

        <Card title="Solves" hint="Across all events">
          <TrendChart series={data.solveTrend} accent="emerald" />
        </Card>

        <Card title="Anti-cheat" hint="Last 24h">
          <div className="grid grid-cols-2 gap-3 p-2">
            <div className="rounded-xl border border-border bg-card/40 p-4">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1.5 inline-flex items-center gap-1.5">
                <ShieldAlert className="size-3 text-amber-500" /> Flag success rate
              </p>
              <p className={cn('text-display tabular text-3xl', successCls)}>
                {successRate}<span className="text-lg">%</span>
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                low = many wrong guesses; check for brute-force
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card/40 p-4">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1.5 inline-flex items-center gap-1.5">
                <Activity className="size-3 text-red-500" /> Rate-limited teams
              </p>
              <p className="text-display tabular text-3xl text-foreground"><CountUp to={data.antiCheat.rateLimitedTeams} /></p>
              <p className="text-[11px] text-muted-foreground mt-1">
                teams hit the 5/60s ceiling today
              </p>
            </div>
          </div>
        </Card>

        <Card title="Question Bank health" hint={`avg freshness ${data.bankHealth.averageFreshness}%`}>
          <div className="space-y-3 p-1">
            <div className="flex items-center justify-between rounded-lg border border-border bg-card/40 px-3 py-2">
              <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground">Avg freshness</span>
              <span className="text-display tabular text-xl text-foreground">{data.bankHealth.averageFreshness}%</span>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border bg-card/40 px-3 py-2">
              <span className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground">Retired</span>
              <span className="text-display tabular text-xl text-foreground">{data.bankHealth.retiredCount}</span>
            </div>
            {data.bankHealth.mostReusedChallenges.length > 0 && (
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-2 inline-flex items-center gap-1.5">
                  <Library className="size-3 text-primary" /> Most reused
                </p>
                <SeriesBars series={data.bankHealth.mostReusedChallenges} accent="violet" maxBars={5} />
              </div>
            )}
          </div>
        </Card>

        <Card title="Top organizations by event count">
          <SeriesBars series={data.topOrgsByEvents} accent="sky" maxBars={8} />
        </Card>

        <Card title="Event type mix">
          <SeriesBars series={data.eventTypeMix} accent="emerald" maxBars={8} />
        </Card>

        <Card title="Most-popular bank categories">
          <SeriesBars series={data.popularCategories} accent="primary" maxBars={8} />
        </Card>
      </div>
    </div>
  );
}

// ── Building blocks ────────────────────────────────────────────────
function StatTile({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="size-3.5 text-primary" />
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">{label}</p>
      </div>
      <p className="text-display tabular text-3xl text-foreground"><CountUp to={value} /></p>
    </div>
  );
}

function Card({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-display text-base text-foreground">{title}</h3>
        {hint && <span className="text-[10px] font-mono text-muted-foreground tabular">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

const ACCENT_BAR: Record<string, string> = {
  primary: 'bg-primary/80',
  emerald: 'bg-emerald-500/80',
  amber: 'bg-amber-500/80',
  violet: 'bg-violet-500/80',
  sky: 'bg-sky-500/80',
};

function SeriesBars({ series, accent = 'primary', maxBars = 8 }: { series: Series[]; accent?: string; maxBars?: number }) {
  const sliced = series.slice(0, maxBars);
  if (sliced.length === 0) {
    return <p className="text-xs text-muted-foreground italic px-2 py-4 text-center">no data yet</p>;
  }
  const max = Math.max(...sliced.map((s) => s.value), 1);
  return (
    <div className="space-y-1.5">
      {sliced.map((s) => {
        const pct = (s.value / max) * 100;
        return (
          <div key={s.label} className="flex items-center gap-2">
            <div className="flex-1 min-w-0 text-xs text-foreground truncate" title={s.label}>
              {s.label}
            </div>
            <div className="relative h-2 w-32 rounded-full bg-muted overflow-hidden">
              <div className={cn('absolute inset-y-0 left-0 rounded-full', ACCENT_BAR[accent])} style={{ width: `${pct}%` }} />
            </div>
            <div className="w-10 text-right text-xs font-mono text-foreground tabular flex-shrink-0">{s.value}</div>
          </div>
        );
      })}
    </div>
  );
}

function TrendChart({ series, accent = 'primary' }: { series: Series[]; accent?: string }) {
  if (series.length === 0) {
    return <p className="text-xs text-muted-foreground italic px-2 py-4 text-center">no data yet</p>;
  }
  const max = Math.max(...series.map((s) => s.value), 1);
  const accentBg = ACCENT_BAR[accent];
  return (
    <div className="flex items-end gap-1.5 h-32">
      {series.map((s) => {
        const pct = (s.value / max) * 100;
        return (
          <div key={s.label} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
            <div className="relative w-full h-full flex items-end">
              <div
                className={cn('w-full rounded-t-md transition-all', accentBg)}
                style={{ height: `${pct}%` }}
                title={`${s.label}: ${s.value}`}
              />
            </div>
            <span className="text-[9px] font-mono text-muted-foreground tabular truncate w-full text-center">
              {s.label.slice(-5)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
