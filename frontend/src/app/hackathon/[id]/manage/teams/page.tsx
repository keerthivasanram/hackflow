'use client';

import { useState, useEffect, use, useMemo } from 'react';
import Link from 'next/link';
import { Users, Check, X, ArrowUp, Download, Search, Loader2, ArrowLeft } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { getRegistrations, approveRegistrations, rejectRegistrations, promoteFromWaitlist, exportToCsv } from '@/lib/services/registration.service';
import { getHackathon } from '@/lib/services/hackathon.service';
import { toast } from '@/store/toastStore';
import { useRefetchOnFocus } from '@/hooks/useRefetchOnFocus';
import { cn, formatDate } from '@/lib/utils';
import type { Registration, RegistrationStatus, Hackathon } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

const STATUS_LABEL: Record<RegistrationStatus, { label: string; color: string }> = {
  PENDING: { label: 'Pending', color: 'bg-amber-500/10 text-amber-300 border-amber-500/30' },
  APPROVED: { label: 'Approved', color: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
  WAITLISTED: { label: 'Waitlisted', color: 'bg-blue-500/10 text-blue-300 border-blue-500/30' },
  REJECTED: { label: 'Rejected', color: 'bg-red-500/10 text-red-300 border-red-500/30' },
  WITHDRAWN: { label: 'Withdrawn', color: 'bg-muted text-muted-foreground border-border' },
};

export default function ManageTeamsPage({ params }: Props) {
  const { id } = use(params);
  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<RegistrationStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const [h, regs] = await Promise.all([getHackathon(id), getRegistrations(id)]);
        setHackathon(h);
        setRegistrations(regs);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  // Keep registrations in sync when returning to the tab.
  useRefetchOnFocus(() => { getRegistrations(id).then(setRegistrations).catch(() => {}); }, !loading);

  const filtered = useMemo(() => {
    let r = registrations;
    if (statusFilter !== 'ALL') r = r.filter((x) => x.status === statusFilter);
    if (search) {
      const q = search.toLowerCase();
      r = r.filter((x) =>
        x.user?.name?.toLowerCase().includes(q) ||
        x.user?.email?.toLowerCase().includes(q) ||
        x.team?.name?.toLowerCase().includes(q),
      );
    }
    return r;
  }, [registrations, statusFilter, search]);

  const stats = useMemo(() => {
    const acc: Record<RegistrationStatus, number> = { PENDING: 0, APPROVED: 0, WAITLISTED: 0, REJECTED: 0, WITHDRAWN: 0 };
    registrations.forEach((r) => { acc[r.status]++; });
    return acc;
  }, [registrations]);

  function toggleSelect(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((r) => r.id)));
  }

  async function handleApprove() {
    if (selected.size === 0) return;
    setActionLoading(true);
    try {
      const { approved } = await approveRegistrations(Array.from(selected));
      setRegistrations(await getRegistrations(id)); // refetch for accurate counts
      setSelected(new Set());
      toast.success(`Approved ${approved} registration${approved === 1 ? '' : 's'}`);
    } catch (e) {
      toast.error('Could not approve', e instanceof Error ? e.message : undefined);
    } finally {
      setActionLoading(false);
    }
  }

  async function handleReject() {
    if (selected.size === 0 || !rejectReason.trim()) return;
    setActionLoading(true);
    try {
      const { rejected } = await rejectRegistrations(Array.from(selected), rejectReason);
      setRegistrations(await getRegistrations(id));
      setSelected(new Set());
      setRejectModalOpen(false);
      setRejectReason('');
      toast.success(`Rejected ${rejected} registration${rejected === 1 ? '' : 's'}`);
    } catch (e) {
      toast.error('Could not reject', e instanceof Error ? e.message : undefined);
    } finally {
      setActionLoading(false);
    }
  }

  async function handlePromote() {
    setActionLoading(true);
    try {
      const result = await promoteFromWaitlist(id, 10);
      setRegistrations(await getRegistrations(id));
      toast.success(`Promoted ${result.promoted} from waitlist`);
    } catch (e) {
      toast.error('Could not promote', e instanceof Error ? e.message : undefined);
    } finally {
      setActionLoading(false);
    }
  }

  function handleExport() {
    const csv = exportToCsv(filtered);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${hackathon?.title ?? 'event'}-registrations.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;
  if (!hackathon) return null;

  const capacityPct = hackathon.maxParticipants ? Math.round((stats.APPROVED / hackathon.maxParticipants) * 100) : 0;

  return (
    <AppShell>
      <Link href={`/hackathon/${id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="size-4" /> Back to Event
      </Link>

      <PageHeader
        title="Manage Teams & Registrations"
        description={hackathon.title}
        breadcrumbs={[{ label: 'Hackathons', href: '/hackathon' }, { label: hackathon.title, href: `/hackathon/${id}` }, { label: 'Manage' }]}
      />

      {/* Stats bar */}
      <div className="grid gap-3 sm:grid-cols-5 mb-5">
        {(Object.keys(STATUS_LABEL) as RegistrationStatus[]).map((s) => (
          <div key={s} className="rounded-xl border border-border bg-card p-3">
            <p className="mono-label-sm text-muted-foreground">{STATUS_LABEL[s].label}</p>
            <p className="mt-1 text-2xl font-extrabold text-foreground tabular-nums">{stats[s]}</p>
          </div>
        ))}
      </div>

      {/* Capacity bar */}
      {hackathon.maxParticipants && (
        <div className="mb-5 rounded-xl border border-border bg-card p-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-sm font-medium text-foreground">Capacity</p>
            <p className="text-sm text-muted-foreground">
              <strong className="text-foreground">{stats.APPROVED}</strong> / {hackathon.maxParticipants} approved · {capacityPct}%
            </p>
          </div>
          <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all" style={{ width: `${Math.min(100, capacityPct)}%` }} />
          </div>
        </div>
      )}

      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="flex-1 max-w-sm relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, team..."
            className="w-full rounded-lg border border-border bg-input pl-10 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {(['ALL', 'PENDING', 'APPROVED', 'WAITLISTED', 'REJECTED'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                statusFilter === s ? 'border-primary/50 bg-brand-soft text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/40',
              )}
            >
              {s === 'ALL' ? 'All' : STATUS_LABEL[s].label}
            </button>
          ))}
        </div>

        <button onClick={handleExport} className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors ml-auto">
          <Download className="size-4" /> Export CSV
        </button>
      </div>

      {/* Bulk actions bar */}
      {selected.size > 0 && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-primary/30 bg-primary/5 px-4 py-2.5">
          <p className="text-sm font-medium text-foreground">{selected.size} selected</p>
          <div className="flex gap-2">
            <button
              onClick={handleApprove}
              disabled={actionLoading}
              className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 transition-all"
            >
              {actionLoading ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
              Approve Selected
            </button>
            <button
              onClick={() => setRejectModalOpen(true)}
              disabled={actionLoading}
              className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
            >
              <X className="size-3.5" /> Reject Selected
            </button>
            {stats.WAITLISTED > 0 && (
              <button
                onClick={handlePromote}
                disabled={actionLoading}
                className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 hover:bg-amber-500/20 disabled:opacity-50 transition-colors"
              >
                <ArrowUp className="size-3.5" /> Promote from Waitlist
              </button>
            )}
            <button onClick={() => setSelected(new Set())} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/30 text-xs">
            <tr>
              <th className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={selected.size === filtered.length && filtered.length > 0}
                  onChange={toggleAll}
                  className="size-4 rounded border-border cursor-pointer accent-[color:var(--primary)]"
                />
              </th>
              <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Participant</th>
              <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Team</th>
              <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Status</th>
              <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Registered</th>
              <th className="px-3 py-2.5 text-left font-medium text-muted-foreground">Details</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((r) => (
              <tr key={r.id} className={cn('border-t border-border hover:bg-muted/30', selected.has(r.id) && 'bg-primary/5')}>
                <td className="px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={selected.has(r.id)}
                    onChange={() => toggleSelect(r.id)}
                    className="size-4 rounded border-border cursor-pointer accent-[color:var(--primary)]"
                  />
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <AvatarWithFallback name={r.user?.name ?? '?'} avatarUrl={r.user?.avatarUrl} size="sm" />
                    <div>
                      <p className="font-medium text-foreground">{r.user?.name}</p>
                      <p className="text-xs text-muted-foreground">{r.user?.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  {r.team ? (
                    <span className="text-foreground">{r.team.name}</span>
                  ) : (
                    <span className="text-xs text-muted-foreground italic">No team yet</span>
                  )}
                </td>
                <td className="px-3 py-2.5">
                  <span className={cn('rounded-full border px-2 py-0.5 text-[11px] font-medium', STATUS_LABEL[r.status].color)}>
                    {STATUS_LABEL[r.status].label}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">
                  {formatDate(r.registeredAt)}
                </td>
                <td className="px-3 py-2.5 text-xs text-muted-foreground">
                  {r.user?.college || r.user?.company || '—'}
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-10 text-center text-sm text-muted-foreground">
                  No registrations match the current filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-lg">
            <h3 className="text-base font-bold text-foreground mb-3">Reject {selected.size} registration{selected.size === 1 ? '' : 's'}</h3>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={4}
              placeholder="Reason for rejection (visible to applicant)"
              className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm resize-none focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
            />
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={() => { setRejectModalOpen(false); setRejectReason(''); }} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors">
                Cancel
              </button>
              <button
                onClick={handleReject}
                disabled={actionLoading || !rejectReason.trim()}
                className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50 transition-colors"
              >
                {actionLoading && <Loader2 className="size-4 animate-spin" />}
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
