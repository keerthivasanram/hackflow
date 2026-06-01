'use client';

import { useState, useEffect, useCallback } from 'react';
import { ScrollText, Search, Loader2, Building2, CalendarDays, User, Server, FileCode2, Users } from 'lucide-react';
import { getAuditLogs } from '@/lib/services/platform.service';
import { cn, formatDateTime } from '@/lib/utils';
import type { AuditEntry } from '@/lib/types';

const TARGET_ICON: Record<string, React.ElementType> = {
  ORGANIZATION: Building2,
  EVENT: CalendarDays,
  USER: User,
  SYSTEM: Server,
  SUBMISSION: FileCode2,
  TEAM: Users,
};

const TARGET_CLS: Record<string, string> = {
  ORGANIZATION: 'text-emerald-300 bg-emerald-500/10',
  EVENT: 'text-blue-300 bg-blue-500/10',
  USER: 'text-purple-300 bg-purple-500/10',
  SYSTEM: 'text-amber-300 bg-amber-500/10',
  SUBMISSION: 'text-cyan-300 bg-cyan-500/10',
  TEAM: 'text-pink-300 bg-pink-500/10',
};

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback((q?: string) => {
    setLoading(true);
    getAuditLogs(q).then(setLogs).finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  // Debounced search
  useEffect(() => {
    const id = setTimeout(() => load(search.trim() || undefined), 300);
    return () => clearTimeout(id);
  }, [search, load]);

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// OPERATIONS</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Audit Logs</h1>
        <p className="mt-1 text-sm text-slate-400">Immutable record of every platform action — who did what, to which target, and when.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search actor, action, or target…"
          className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="grid grid-cols-[1.2fr_1.5fr_1.5fr_0.8fr_1fr] gap-3 border-b border-border px-4 py-2.5">
          {['Actor', 'Action', 'Target', 'IP', 'Time'].map((h) => (
            <span key={h} className="mono-label-sm text-slate-500">{h}</span>
          ))}
        </div>
        {loading ? (
          <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-slate-500" /></div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-16 text-slate-500">
            <ScrollText className="size-6" />
            <p className="text-sm">No matching audit entries.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {logs.map((a) => {
              const Icon = TARGET_ICON[a.targetType] ?? Server;
              return (
                <li key={a.id} className="grid grid-cols-[1.2fr_1.5fr_1.5fr_0.8fr_1fr] items-center gap-3 px-4 py-3 text-sm">
                  <span className="truncate font-medium text-foreground">{a.actorName}</span>
                  <span className="truncate text-slate-300">{a.action}</span>
                  <span className="flex min-w-0 items-center gap-2">
                    <span className={cn('flex size-6 flex-shrink-0 items-center justify-center rounded', TARGET_CLS[a.targetType] ?? 'text-slate-300 bg-slate-500/10')}>
                      <Icon className="size-3.5" />
                    </span>
                    <span className="truncate text-slate-300">{a.target}</span>
                  </span>
                  <span className="truncate font-mono text-xs text-slate-500">{a.ip ?? '—'}</span>
                  <span className="truncate text-xs tabular-nums text-slate-500">{formatDateTime(a.createdAt)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
