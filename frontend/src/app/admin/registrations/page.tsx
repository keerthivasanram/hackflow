'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ClipboardCheck, Loader2, ArrowRight, Clock, CheckCircle2, Users } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { getAllHackathons } from '@/lib/services/admin.service';
import { getRegistrations } from '@/lib/services/registration.service';
import { formatDate } from '@/lib/utils';
import type { Hackathon, HackathonStatus } from '@/lib/types';

interface Row {
  event: Hackathon;
  pending: number;
  approved: number;
  waitlisted: number;
}

export default function RegistrationsOverviewPage() {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const { data } = await getAllHackathons();
        const events = data ?? [];
        const withCounts = await Promise.all(
          events.map(async (event) => {
            const regs = await getRegistrations(event.id);
            return {
              event,
              pending: regs.filter((r) => r.status === 'PENDING').length,
              approved: regs.filter((r) => r.status === 'APPROVED').length,
              waitlisted: regs.filter((r) => r.status === 'WAITLISTED').length,
            };
          }),
        );
        // Surface events with pending work first.
        withCounts.sort((a, b) => b.pending - a.pending);
        setRows(withCounts);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const totalPending = rows.reduce((s, r) => s + r.pending, 0);

  return (
    <AppShell>
      <PageHeader
        title="Registrations"
        description="Approve and manage participant sign-ups across all your events."
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Registrations' }]}
      />

      {!loading && (
        <div className="mb-5 grid grid-cols-3 gap-3 max-w-md">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
            <p className="text-2xl font-extrabold tabular-nums text-amber-300">{totalPending}</p>
            <p className="mono-label-sm mt-0.5 text-muted-foreground">Pending</p>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
            <p className="text-2xl font-extrabold tabular-nums text-emerald-300">{rows.reduce((s, r) => s + r.approved, 0)}</p>
            <p className="mono-label-sm mt-0.5 text-muted-foreground">Approved</p>
          </div>
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-3">
            <p className="text-2xl font-extrabold tabular-nums text-blue-300">{rows.reduce((s, r) => s + r.waitlisted, 0)}</p>
            <p className="mono-label-sm mt-0.5 text-muted-foreground">Waitlisted</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={ClipboardCheck} title="No events" description="Registration queues appear here once events are created." />
      ) : (
        <div className="max-w-4xl space-y-3">
          {rows.map(({ event, pending, approved, waitlisted }) => (
            <Link
              key={event.id}
              href={`/hackathon/${event.id}/manage/teams`}
              className="group flex items-center gap-4 rounded-xl border border-border bg-card p-4 hover:border-primary/40 hover:bg-primary/5 transition-colors"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-bold text-foreground truncate">{event.title}</p>
                  <StatusBadge status={event.status as HackathonStatus} size="sm" />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                  <span className="flex items-center gap-1 text-amber-300"><Clock className="size-3.5" />{pending} pending</span>
                  <span className="flex items-center gap-1 text-emerald-300"><CheckCircle2 className="size-3.5" />{approved} approved</span>
                  <span className="flex items-center gap-1 text-blue-300"><Users className="size-3.5" />{waitlisted} waitlisted</span>
                  <span className="text-muted-foreground">Deadline {formatDate(event.submissionDeadline)}</span>
                </div>
              </div>
              {pending > 0 && (
                <span className="flex-shrink-0 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 mono-label-sm text-amber-300">{pending} TO REVIEW</span>
              )}
              <ArrowRight className="size-4 flex-shrink-0 text-muted-foreground group-hover:text-primary transition-colors" />
            </Link>
          ))}
        </div>
      )}
    </AppShell>
  );
}
