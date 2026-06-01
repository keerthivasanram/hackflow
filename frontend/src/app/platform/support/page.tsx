'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  LifeBuoy, Loader2, Building2, User, ShieldAlert, CreditCard, Wrench, HelpCircle, Check, UserCheck,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { getSupportTickets, updateTicket } from '@/lib/services/platform.service';
import { useAuth } from '@/hooks/useAuth';
import { cn, timeAgo } from '@/lib/utils';
import type { SupportTicket, TicketStatus, TicketCategory } from '@/lib/types';

const STATUS_CLS: Record<TicketStatus, string> = {
  OPEN: 'bg-red-500/10 text-red-300 border-red-500/30',
  IN_PROGRESS: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  RESOLVED: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  CLOSED: 'bg-slate-500/10 text-slate-400 border-slate-600/40',
};

const CATEGORY_ICON: Record<TicketCategory, React.ElementType> = {
  ABUSE: ShieldAlert, PAYMENT: CreditCard, TECHNICAL: Wrench, OTHER: HelpCircle,
};

const PRIORITY_LABEL: Record<number, { label: string; cls: string }> = {
  1: { label: 'P1 · Urgent', cls: 'text-red-300' },
  2: { label: 'P2 · Normal', cls: 'text-amber-300' },
  3: { label: 'P3 · Low', cls: 'text-slate-400' },
};

const FILTERS: (TicketStatus | 'ALL')[] = ['ALL', 'OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];

export default function SupportPage() {
  const { user } = useAuth();
  const actor = user?.name ?? 'Support Agent';
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<TicketStatus | 'ALL'>('OPEN');
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    getSupportTickets().then(setTickets).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (filter === 'ALL' ? tickets : tickets.filter((t) => t.status === filter)),
    [tickets, filter],
  );

  async function patch(id: string, p: Partial<Pick<SupportTicket, 'status' | 'assignedTo'>>) {
    setBusy(id);
    try {
      await updateTicket(id, p, actor);
      setTickets((ts) => ts.map((t) => (t.id === id ? { ...t, ...p } : t)));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// OPERATIONS</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Support</h1>
        <p className="mt-1 text-sm text-slate-400">Triage and resolve tickets from organizations and participants.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {([['OPEN', 'Open', 'red'], ['IN_PROGRESS', 'In Progress', 'amber'], ['RESOLVED', 'Resolved', 'emerald'], ['CLOSED', 'Closed', 'slate']] as const).map(([s, label, tone]) => (
          <div key={s} className="rounded-xl border border-border bg-card p-4">
            <p className={cn('text-2xl font-extrabold tabular-nums', { red: 'text-red-300', amber: 'text-amber-300', emerald: 'text-emerald-300', slate: 'text-slate-400' }[tone])}>
              {tickets.filter((t) => t.status === s).length}
            </p>
            <p className="mono-label-sm mt-1 text-slate-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((s) => (
          <button key={s} onClick={() => setFilter(s)}
            className={cn('mono-label-sm rounded-md border px-3 py-1.5 transition-all',
              filter === s ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' : 'border-border bg-card text-slate-400 hover:border-slate-700')}>
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-slate-500" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={LifeBuoy} title="No tickets" description="Tickets matching this filter will appear here." />
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const Icon = CATEGORY_ICON[t.category] ?? HelpCircle;
            const prio = PRIORITY_LABEL[t.priority] ?? PRIORITY_LABEL[2];
            const closed = t.status === 'RESOLVED' || t.status === 'CLOSED';
            return (
              <div key={t.id} className="flex items-start gap-4 rounded-xl border border-border bg-card p-4">
                <div className="flex size-10 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                  <Icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-foreground">{t.subject}</p>
                    <span className={cn('rounded-md border px-2 py-0.5 mono-label-sm', STATUS_CLS[t.status])}>{t.status.replace('_', ' ')}</span>
                    <span className={cn('mono-label-sm', prio.cls)}>{prio.label}</span>
                    <span className="mono-label-sm text-slate-500">{t.category}</span>
                  </div>
                  <p className="mt-1.5 text-sm text-slate-300">{t.description}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    {t.org && <span className="flex items-center gap-1"><Building2 className="size-3.5" />{t.org}</span>}
                    <span className="flex items-center gap-1"><User className="size-3.5" />{t.openedBy}</span>
                    {t.assignedTo && <span className="flex items-center gap-1 text-emerald-400"><UserCheck className="size-3.5" />{t.assignedTo}</span>}
                    <span className="text-slate-600">· {timeAgo(t.createdAt)}</span>
                  </div>
                </div>
                {!closed && (
                  <div className="flex flex-shrink-0 flex-col gap-2">
                    {!t.assignedTo && (
                      <button onClick={() => patch(t.id, { assignedTo: actor, status: 'IN_PROGRESS' })} disabled={busy === t.id}
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:bg-muted disabled:opacity-50">
                        {busy === t.id ? <Loader2 className="size-3.5 animate-spin" /> : <UserCheck className="size-3.5" />} Assign me
                      </button>
                    )}
                    <button onClick={() => patch(t.id, { status: 'RESOLVED' })} disabled={busy === t.id}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 glow-cyan transition-all hover:bg-emerald-400 disabled:opacity-50">
                      {busy === t.id ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Resolve
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
