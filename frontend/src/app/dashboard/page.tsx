'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePermissions } from '@/hooks/usePermissions';
import { AppShell } from '@/components/layout/AppShell';
import { Can } from '@/components/auth/Can';
import { DASHBOARD_MODULES, type DashboardModule } from '@/components/dashboard/modules';
import { Calendar, ChevronDown, Upload, LayoutGrid, Activity, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

function DashboardHeader() {
  return (
    <div className="flex items-start justify-between mb-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground leading-tight">Dashboard</h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">Your institution at a glance</p>
      </div>
      <Can anyOf={['institution:view_analytics', 'event:create']}>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-[12px] font-medium text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors">
            <Calendar className="size-3 text-muted-foreground" />
            <span className="hidden sm:inline">May 18 – May 24</span>
            <ChevronDown className="size-3 text-muted-foreground" />
          </button>
          <Can permission="report:export">
            <button className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-[12px] font-bold text-white shadow-card hover:opacity-90 transition-all">
              <Upload className="size-3" /> Export
            </button>
          </Can>
        </div>
      </Can>
    </div>
  );
}

function SectionHeading({ icon: Icon, label }: { icon: React.ElementType; label: string }) {
  return (
    <div className="flex items-center gap-2.5 mb-3">
      <Icon className="size-3.5 text-muted-foreground" />
      <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">{label}</h2>
      <div className="h-px flex-1 bg-border" />
    </div>
  );
}

/** Stat-card modules — each renders its own 4-column grid. */
function OverviewSection({ modules }: { modules: DashboardModule[] }) {
  if (modules.length === 0) return null;
  return (
    <section>
      <SectionHeading icon={LayoutGrid} label="Overview" />
      <div className="space-y-2">
        {modules.map((m) => { const C = m.component; return <C key={m.id} />; })}
      </div>
    </section>
  );
}

/** Main-zone panels — 2-column grid with orphan-last-item promotion to full width. */
function OperationsSection({ modules }: { modules: DashboardModule[] }) {
  if (modules.length === 0) return null;
  // Simulate 2-column CSS grid auto-placement to detect an orphaned last item.
  // span-2 items always fill the full row; span-1 items pair up. If the last
  // item ends up alone at col-0 with span-1, bump it to span-2.
  let col = 0;
  const placements = modules.map((m) => {
    const s = m.mainSpan ?? 1;
    if (col + s > 2) col = 0;
    const start = col;
    col = (col + s) % 2;
    return start;
  });
  return (
    <section>
      <SectionHeading icon={Activity} label="Operations" />
      <div className="grid gap-2 lg:grid-cols-2">
        {modules.map((m, idx) => {
          const C = m.component;
          const span = m.mainSpan ?? 1;
          const isLast = idx === modules.length - 1;
          const effectiveSpan = isLast && placements[idx] === 0 && span === 1 ? 2 : span;
          return (
            <div key={m.id} className={effectiveSpan === 2 ? 'lg:col-span-2' : 'lg:col-span-1'}>
              <C />
            </div>
          );
        })}
      </div>
    </section>
  );
}

/** Right-rail panels — stacked under a single section heading. */
function InsightsRail({ modules }: { modules: DashboardModule[] }) {
  if (modules.length === 0) return null;
  return (
    <section>
      <SectionHeading icon={Sparkles} label="Insights" />
      <div className="space-y-2">
        {modules.map((m) => { const C = m.component; return <C key={m.id} />; })}
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { can, canAny, permissions } = usePermissions();

  // Platform-team members have a dedicated command center — never strand them here.
  const isPlatform = permissions.some((p) => p.startsWith('platform:'));
  useEffect(() => {
    if (isPlatform) router.replace('/platform');
  }, [isPlatform, router]);
  if (isPlatform) return null;

  const isVisible = (m: DashboardModule) => {
    if (m.permission) return can(m.permission);
    if (m.anyOf) return canAny(m.anyOf);
    return true;
  };

  const visible = DASHBOARD_MODULES.filter(isVisible);
  const inZone = (zone: DashboardModule['zone']) => visible.filter((m) => m.zone === zone);

  const stats = inZone('stats');
  const main = inZone('main');
  const rail = inZone('rail');
  const hasRail = rail.length > 0;

  return (
    <AppShell wide>
      <DashboardHeader />

      {visible.length === 0 ? (
        <div className="rounded-lg border border-border bg-card p-10 text-center">
          <p className="text-sm text-muted-foreground">No dashboard modules available for your role.</p>
        </div>
      ) : (
        <div className={cn('grid gap-6', hasRail && 'xl:grid-cols-[1fr_280px]')}>
          <div className="space-y-6 min-w-0">
            <OverviewSection modules={stats} />
            <OperationsSection modules={main} />
          </div>
          {hasRail && <InsightsRail modules={rail} />}
        </div>
      )}
    </AppShell>
  );
}
