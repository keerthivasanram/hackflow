'use client';

import { useEffect, useState } from 'react';
import {
  BarChart3, CalendarDays, Users, Trophy, Flag, Award, Filter, Loader2, AlertCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { CountUp } from '@/components/common/Counters';
import { useAuthStore } from '@/store/authStore';
import { getOrgAnalytics } from '@/lib/services/platform.service';
import { cn } from '@/lib/utils';
import type { OrgAnalytics, Series } from '@/lib/types';

export default function OrgAnalyticsPage() {
  const { user } = useAuthStore();
  const orgId = user?.institution?.id;
  const [data, setData] = useState<OrgAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!orgId) { setLoading(false); return; }
    getOrgAnalytics(orgId)
      .then(setData)
      .catch((e) => setErr(e instanceof Error ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [orgId]);

  if (loading) return <AppShell><div className="flex justify-center py-24"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div></AppShell>;

  if (!orgId) {
    return (
      <AppShell>
        <EmptyMessage title="No organization" body="You're not associated with an organization. Join or create one to see analytics." />
      </AppShell>
    );
  }

  if (err || !data) {
    return (
      <AppShell>
        <EmptyMessage title="Couldn't load analytics" body={err ?? 'Unknown error'} />
      </AppShell>
    );
  }

  const t = data.totals;

  return (
    <AppShell>
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 mb-5">
        <div className="absolute inset-0 mesh-hero opacity-60 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
            <BarChart3 className="size-3" /> Org · Analytics
          </span>
          <h1 className="mt-3 text-display text-3xl sm:text-4xl text-foreground leading-[1.05]">
            {user?.institution?.name ?? 'Your org'} <span className="text-gradient-electric">at a glance</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Your events, your members, your funnel. Scope: this organization only.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7 mb-5">
        <StatTile icon={CalendarDays} label="Events"        value={t.events} />
        <StatTile icon={Users}        label="Members"       value={t.members} />
        <StatTile icon={Users}        label="Registrations" value={t.registrations} />
        <StatTile icon={Users}        label="Teams"         value={t.teams} />
        <StatTile icon={Trophy}       label="Submissions"   value={t.submissions} />
        <StatTile icon={Flag}         label="Solves"        value={t.solves} />
        <StatTile icon={Award}        label="Certificates"  value={t.certificatesIssued} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Participation funnel" hint="Registered → Certified">
          <Funnel series={data.funnel} />
        </Card>

        <Card title="Events by status">
          <SeriesBars series={data.eventStatusBreakdown} accent="primary" maxBars={9} />
        </Card>

        <Card title="Event creation" hint="Last 12 months">
          <TrendChart series={data.eventCreationTrend} />
        </Card>

        <Card title="Submissions over time" hint="Last 12 months">
          <TrendChart series={data.submissionTrend} accent="emerald" />
        </Card>

        <Card title="Top events by participation">
          <SeriesBars series={data.topEventsByParticipation} accent="sky" maxBars={5} />
        </Card>

        <Card title="Event type mix">
          <SeriesBars series={data.eventTypeMix} accent="violet" maxBars={6} />
        </Card>
      </div>
    </AppShell>
  );
}

function StatTile({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="size-3.5 text-primary" />
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground truncate">{label}</p>
      </div>
      <p className="text-display tabular text-2xl text-foreground"><CountUp to={value} /></p>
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

function EmptyMessage({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-10 text-center">
      <AlertCircle className="size-8 mx-auto text-muted-foreground mb-3" />
      <p className="text-display text-lg text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">{body}</p>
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
            <div className="flex-1 min-w-0 text-xs text-foreground truncate" title={s.label}>{s.label}</div>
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
  return (
    <div className="flex items-end gap-1.5 h-32">
      {series.map((s) => {
        const pct = (s.value / max) * 100;
        return (
          <div key={s.label} className="flex-1 flex flex-col items-center gap-1.5 min-w-0">
            <div className="relative w-full h-full flex items-end">
              <div
                className={cn('w-full rounded-t-md transition-all', ACCENT_BAR[accent])}
                style={{ height: `${pct}%` }}
                title={`${s.label}: ${s.value}`}
              />
            </div>
            <span className="text-[9px] font-mono text-muted-foreground tabular truncate w-full text-center">{s.label.slice(-5)}</span>
          </div>
        );
      })}
    </div>
  );
}

function Funnel({ series }: { series: Series[] }) {
  if (series.length === 0) return <p className="text-xs text-muted-foreground italic px-2 py-4 text-center">no data yet</p>;
  const max = Math.max(...series.map((s) => s.value), 1);
  return (
    <div className="space-y-3">
      {series.map((s, i) => {
        const pct = (s.value / max) * 100;
        const prev = i > 0 ? series[i - 1].value : null;
        const conversion = prev && prev > 0 ? Math.round((s.value / prev) * 100) : null;
        return (
          <div key={s.label}>
            <div className="flex items-baseline justify-between mb-1.5">
              <p className="text-[11px] font-bold tracking-wider uppercase text-foreground">{s.label}</p>
              <div className="text-right">
                <p className="text-display tabular text-lg text-foreground inline-block">{s.value}</p>
                {conversion !== null && (
                  <span className={cn('ml-2 text-[10px] font-mono tabular', conversion >= 70 ? 'text-emerald-600' : conversion >= 40 ? 'text-amber-600' : 'text-red-600')}>
                    {conversion}% conv.
                  </span>
                )}
              </div>
            </div>
            <div className="relative h-3 rounded-full bg-muted overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 rounded-full gradient-electric"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
