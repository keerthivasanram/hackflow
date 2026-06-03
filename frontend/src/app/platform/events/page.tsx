'use client';

import { useState, useEffect, useMemo } from 'react';
import { CalendarDays, Loader2, Search, Building2, Users, FileCode2, Radio } from 'lucide-react';
import { getCrossOrgEvents } from '@/lib/services/platform.service';
import { cn } from '@/lib/utils';
import type { Hackathon, HackathonStatus } from '@/lib/types';

type Row = Hackathon & { org: string };
type StatusFilter = HackathonStatus | 'ALL';

const STATUS_CLS: Record<HackathonStatus, string> = {
  DRAFT: 'bg-slate-500/10 text-slate-300 border-slate-600/40',
  PENDING_REVIEW: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  PUBLISHED: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
  UPCOMING: 'bg-sky-500/10 text-sky-300 border-sky-500/30',
  ACTIVE: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  JUDGING: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
  COMPLETED: 'bg-slate-500/10 text-slate-400 border-slate-600/40',
  REJECTED: 'bg-red-500/10 text-red-300 border-red-500/30',
  ARCHIVED: 'bg-slate-500/5 text-slate-500 border-slate-700/40',
};

const FILTERS: StatusFilter[] = ['ALL', 'ACTIVE', 'PUBLISHED', 'JUDGING', 'COMPLETED', 'DRAFT', 'ARCHIVED'];

export default function PlatformEventsPage() {
  const [events, setEvents] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [q, setQ] = useState('');

  useEffect(() => {
    getCrossOrgEvents().then(setEvents).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return events.filter((e) =>
      (filter === 'ALL' || e.status === filter) &&
      (!term || e.title.toLowerCase().includes(term) || e.org.toLowerCase().includes(term)),
    );
  }, [events, filter, q]);

  const liveCount = events.filter((e) => e.status === 'ACTIVE').length;

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// GOVERNANCE</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Events</h1>
        <p className="mt-1 text-sm text-slate-400">Every event across every organization — live participation and submission counts.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Total Events', value: events.length, tone: 'emerald' },
          { label: 'Live Now', value: liveCount, tone: 'emerald', live: true },
          { label: 'In Judging', value: events.filter((e) => e.status === 'JUDGING').length, tone: 'purple' },
          { label: 'Completed', value: events.filter((e) => e.status === 'COMPLETED').length, tone: 'slate' },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-card p-4">
            <div className="flex items-center gap-2">
              {c.live && <Radio className="size-3.5 text-emerald-400 pulse-emerald" />}
              <p className="text-2xl font-extrabold tabular-nums leading-none text-foreground">{c.value}</p>
            </div>
            <p className="mono-label-sm mt-1.5 text-slate-500">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events or organizations…"
            className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((s) => (
            <button key={s} onClick={() => setFilter(s)}
              className={cn('mono-label-sm rounded-md border px-3 py-1.5 transition-all',
                filter === s ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' : 'border-border bg-card text-slate-400 hover:border-slate-700')}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-slate-500" /></div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid grid-cols-[2fr_1.2fr_1fr_0.8fr_0.8fr] gap-3 border-b border-border px-4 py-2.5">
            {['Event', 'Organization', 'Status', 'Teams', 'Subs'].map((h) => (
              <span key={h} className="mono-label-sm text-slate-500">{h}</span>
            ))}
          </div>
          <ul className="divide-y divide-border">
            {filtered.map((e) => (
              <li key={e.id} className="grid grid-cols-[2fr_1.2fr_1fr_0.8fr_0.8fr] items-center gap-3 px-4 py-3 text-sm">
                <span className="flex min-w-0 items-center gap-2">
                  <CalendarDays className="size-4 flex-shrink-0 text-emerald-400" />
                  <span className="truncate font-medium text-foreground">{e.title}</span>
                </span>
                <span className="flex min-w-0 items-center gap-1.5 text-slate-300">
                  <Building2 className="size-3.5 flex-shrink-0 text-slate-500" /><span className="truncate">{e.org}</span>
                </span>
                <span><span className={cn('rounded-md border px-2 py-0.5 mono-label-sm', STATUS_CLS[e.status])}>{e.status}</span></span>
                <span className="flex items-center gap-1 tabular-nums text-slate-300"><Users className="size-3.5 text-slate-500" />{e.teamCount ?? 0}</span>
                <span className="flex items-center gap-1 tabular-nums text-slate-300"><FileCode2 className="size-3.5 text-slate-500" />{e.submissionCount ?? 0}</span>
              </li>
            ))}
          </ul>
          {filtered.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No events match.</p>}
        </div>
      )}
    </div>
  );
}
