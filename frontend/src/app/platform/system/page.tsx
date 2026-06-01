'use client';

import { useState, useEffect } from 'react';
import { ServerCog, Cpu, HardDrive, AlertTriangle, Activity, Database, Layers } from 'lucide-react';
import { getSystemHealth } from '@/lib/services/platform.service';
import { cn } from '@/lib/utils';
import type { SystemHealth } from '@/lib/types';

function Gauge({ label, value, max, unit, icon: Icon, invert }: { label: string; value: number; max: number; unit?: string; icon: React.ElementType; invert?: boolean }) {
  const pct = Math.min(100, (value / max) * 100);
  // invert=true means high values are bad (errors, latency, queue). Otherwise high is good (uptime).
  const bad = invert ? pct > 66 : pct < 50;
  const warn = invert ? pct > 33 : pct < 80;
  const tone = bad ? 'red' : warn ? 'amber' : 'emerald';
  const barCls = { red: 'bg-red-400', amber: 'bg-amber-400', emerald: 'bg-emerald-400' }[tone];
  const textCls = { red: 'text-red-300', amber: 'text-amber-300', emerald: 'text-emerald-300' }[tone];
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm text-slate-400"><Icon className="size-4 text-slate-500" />{label}</span>
        <span className={cn('size-2 rounded-full pulse-emerald', barCls)} />
      </div>
      <p className={cn('mt-3 text-3xl font-extrabold tabular-nums leading-none', textCls)}>
        {value.toLocaleString()}<span className="ml-0.5 text-base text-slate-500">{unit}</span>
      </p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
        <div className={cn('h-full rounded-full transition-all', barCls)} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function SystemHealthPage() {
  const [h, setH] = useState<SystemHealth | null>(null);

  useEffect(() => {
    let on = true;
    const tick = () => getSystemHealth().then((d) => on && setH(d));
    tick();
    const id = setInterval(tick, 5000);
    return () => { on = false; clearInterval(id); };
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="mono-label-sm text-emerald-400">// MONITOR</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">System Health</h1>
          <p className="mt-1 text-sm text-slate-400">Live infrastructure telemetry. Polls every 5s.</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1">
          <span className="size-1.5 rounded-full bg-emerald-400 pulse-emerald" />
          <span className="mono-label-sm text-emerald-300">OPERATIONAL</span>
        </span>
      </div>

      {!h ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl border border-border bg-card" />
          ))}
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Gauge label="API Uptime" value={Number(h.apiUptime.toFixed(2))} max={100} unit="%" icon={Cpu} />
          <Gauge label="Storage Used" value={h.storageUsedPct} max={100} unit="%" icon={HardDrive} invert />
          <Gauge label="API Errors / min" value={h.apiErrorsPerMin} max={30} icon={AlertTriangle} invert />
          <Gauge label="Realtime Connections" value={h.realtimeConnections} max={2000} icon={Activity} />
          <Gauge label="Queue Depth" value={h.queueDepth} max={100} icon={Layers} invert />
          <Gauge label="DB Latency" value={h.dbLatencyMs} max={100} unit="ms" icon={Database} invert />
        </div>
      )}

      <section className="rounded-xl border border-border bg-card p-5">
        <div className="mb-3 flex items-center gap-2">
          <ServerCog className="size-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-foreground">Services</h2>
        </div>
        <ul className="divide-y divide-border">
          {['API Gateway', 'WebSocket Server', 'PostgreSQL', 'Redis Cache', 'Object Storage', 'Background Workers'].map((svc) => (
            <li key={svc} className="flex items-center justify-between py-2.5">
              <span className="text-sm text-slate-300">{svc}</span>
              <span className="flex items-center gap-1.5 mono-label-sm text-emerald-300">
                <span className="size-1.5 rounded-full bg-emerald-400" /> HEALTHY
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
