'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Inbox, Check, X, Loader2, Globe, Users, Mail, Copy, CheckCircle2,
  CalendarClock, Building2, Flag, MessageSquareWarning,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import {
  getOrganizationRequests, approveOrganizationRequest, rejectOrganizationRequest,
} from '@/lib/services/org.service';
import { getEventsForReview, approveEvent, rejectEvent, recordAudit } from '@/lib/services/platform.service';
import { useAuth } from '@/hooks/useAuth';
import { cn, timeAgo } from '@/lib/utils';
import type { OrganizationRequest, OrgRequestStatus, ReviewEvent } from '@/lib/types';

type Tab = 'orgs' | 'events';

const STATUS_CLS: Record<OrgRequestStatus, string> = {
  PENDING: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  APPROVED: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  REJECTED: 'bg-red-500/10 text-red-300 border-red-500/30',
};

export default function ApprovalsPage() {
  const { user } = useAuth();
  const actor = user?.name ?? 'Platform Owner';
  const [tab, setTab] = useState<Tab>('orgs');

  // Org requests
  const [requests, setRequests] = useState<OrganizationRequest[]>([]);
  const [orgFilter, setOrgFilter] = useState<OrgRequestStatus | 'ALL'>('PENDING');
  const [actioning, setActioning] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Event review
  const [events, setEvents] = useState<ReviewEvent[]>([]);
  const [evtAction, setEvtAction] = useState<string | null>(null);
  const [evtReject, setEvtReject] = useState<{ id: string; mode: 'reject' | 'changes' } | null>(null);
  const [evtReason, setEvtReason] = useState('');

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getOrganizationRequests(), getEventsForReview()])
      .then(([r, e]) => { setRequests(r); setEvents(e); })
      .finally(() => setLoading(false));
  }, []);

  const filteredReq = useMemo(
    () => (orgFilter === 'ALL' ? requests : requests.filter((r) => r.status === orgFilter)),
    [requests, orgFilter],
  );

  const pendingOrgs = requests.filter((r) => r.status === 'PENDING').length;

  async function handleApprove(id: string) {
    setActioning(id);
    try {
      const { inviteLink } = await approveOrganizationRequest(id);
      const req = requests.find((r) => r.id === id);
      setRequests((rs) => rs.map((r) => (r.id === id ? { ...r, status: 'APPROVED' as OrgRequestStatus } : r)));
      setInviteLink(inviteLink);
      if (req) recordAudit(actor, 'Approved organization request', 'ORGANIZATION', req.orgName);
    } finally {
      setActioning(null);
    }
  }

  async function handleReject() {
    if (!rejectId || !rejectReason.trim()) return;
    setActioning(rejectId);
    try {
      await rejectOrganizationRequest(rejectId, rejectReason);
      const req = requests.find((r) => r.id === rejectId);
      setRequests((rs) => rs.map((r) => (r.id === rejectId ? { ...r, status: 'REJECTED' as OrgRequestStatus, rejectionReason: rejectReason } : r)));
      if (req) recordAudit(actor, `Rejected organization request (${rejectReason})`, 'ORGANIZATION', req.orgName);
      setRejectId(null);
      setRejectReason('');
    } finally {
      setActioning(null);
    }
  }

  async function handleEvtApprove(id: string) {
    setEvtAction(id);
    try {
      await approveEvent(id, actor);
      setEvents((es) => es.filter((e) => e.id !== id));
    } finally {
      setEvtAction(null);
    }
  }

  async function handleEvtReject() {
    if (!evtReject || !evtReason.trim()) return;
    setEvtAction(evtReject.id);
    try {
      if (evtReject.mode === 'reject') {
        await rejectEvent(evtReject.id, evtReason, actor);
        setEvents((es) => es.filter((e) => e.id !== evtReject.id));
      } else {
        const ev = events.find((e) => e.id === evtReject.id);
        if (ev) recordAudit(actor, `Requested changes (${evtReason})`, 'EVENT', ev.title);
        setEvents((es) => es.filter((e) => e.id !== evtReject.id));
      }
      setEvtReject(null);
      setEvtReason('');
    } finally {
      setEvtAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// GOVERNANCE</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Approvals</h1>
        <p className="mt-1 text-sm text-slate-400">Review incoming organizations and events awaiting publish.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {([['orgs', 'Organizations', pendingOrgs], ['events', 'Events', events.length]] as const).map(([key, label, count]) => (
          <button key={key} onClick={() => setTab(key)}
            className={cn('relative flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors',
              tab === key ? 'text-emerald-300' : 'text-slate-400 hover:text-foreground')}>
            {label}
            {count > 0 && <span className="rounded-full bg-amber-500/15 px-1.5 py-0.5 mono-label-sm text-amber-300">{count}</span>}
            {tab === key && <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-emerald-400" />}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="size-5 animate-spin text-slate-500" /></div>
      ) : tab === 'orgs' ? (
        <div className="space-y-5">
          {/* Filter chips */}
          <div className="flex gap-2">
            {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map((s) => (
              <button key={s} onClick={() => setOrgFilter(s)}
                className={cn('mono-label-sm rounded-md border px-3 py-1.5 transition-all',
                  orgFilter === s ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' : 'border-border bg-card text-slate-400 hover:border-slate-700')}>
                {s}
              </button>
            ))}
          </div>

          {inviteLink && (
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 size-5 flex-shrink-0 text-emerald-400" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-emerald-300">Organization approved — invite sent</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">The admin gets this link to set their password:</p>
                  <div className="mt-2 flex items-center gap-2">
                    <code className="flex-1 truncate rounded surface-inset border border-border px-2 py-1.5 font-mono text-[11px] text-foreground">{inviteLink}</code>
                    <button onClick={() => { navigator.clipboard.writeText(inviteLink); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                      className="btn-copy px-2 py-1.5 text-xs font-medium">
                      {copied ? <CheckCircle2 className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>
                <button onClick={() => setInviteLink(null)} className="text-slate-500 hover:text-foreground"><X className="size-4" /></button>
              </div>
            </div>
          )}

          {filteredReq.length === 0 ? (
            <EmptyState icon={Inbox} title="No requests" description="Requests will appear here as organizations sign up." />
          ) : (
            <div className="space-y-3">
              {filteredReq.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Building2 className="size-4 text-emerald-400" />
                        <h3 className="text-base font-bold text-foreground">{r.orgName}</h3>
                        <span className={cn('rounded-md border px-2 py-0.5 mono-label-sm', STATUS_CLS[r.status])}>{r.status}</span>
                        <span className="mono-label-sm text-slate-500">{r.orgType}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                        <span className="flex items-center gap-1.5"><Mail className="size-3.5" />{r.contactName} · {r.contactEmail}</span>
                        {r.website && <span className="flex items-center gap-1.5"><Globe className="size-3.5" />{r.website}</span>}
                        {r.expectedUsers && <span className="flex items-center gap-1.5"><Users className="size-3.5" />~{r.expectedUsers} users</span>}
                        <span className="text-slate-600">{timeAgo(r.createdAt)}</span>
                      </div>
                      {r.message && <p className="mt-3 text-sm leading-relaxed text-slate-300">{r.message}</p>}
                      {r.status === 'REJECTED' && r.rejectionReason && (
                        <p className="mt-2 text-xs text-red-300">Rejected: {r.rejectionReason}</p>
                      )}
                    </div>
                    {r.status === 'PENDING' && (
                      <div className="flex flex-shrink-0 gap-2">
                        <button onClick={() => handleApprove(r.id)} disabled={actioning === r.id}
                          className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 glow-cyan transition-all hover:bg-emerald-400 disabled:opacity-50">
                          {actioning === r.id ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Approve
                        </button>
                        <button onClick={() => setRejectId(r.id)} disabled={actioning === r.id}
                          className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20">
                          <X className="size-3.5" /> Reject
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        // Events tab
        events.length === 0 ? (
          <EmptyState icon={CalendarClock} title="No events awaiting review" description="Events submitted for review will appear here before going live." />
        ) : (
          <div className="space-y-3">
            {events.map((e) => (
              <div key={e.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <CalendarClock className="size-4 text-emerald-400" />
                      <h3 className="text-base font-bold text-foreground">{e.title}</h3>
                      <span className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 mono-label-sm text-amber-300">PENDING REVIEW</span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
                      <span className="flex items-center gap-1.5"><Building2 className="size-3.5" />{e.org}</span>
                      <span className="mono-label-sm text-slate-500">{e.type}</span>
                      <span className="text-slate-600">submitted {timeAgo(e.submittedAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-shrink-0 flex-wrap justify-end gap-2">
                    <button onClick={() => handleEvtApprove(e.id)} disabled={evtAction === e.id}
                      className="flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 glow-cyan transition-all hover:bg-emerald-400 disabled:opacity-50">
                      {evtAction === e.id ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Approve
                    </button>
                    <button onClick={() => { setEvtReject({ id: e.id, mode: 'changes' }); setEvtReason(''); }} disabled={evtAction === e.id}
                      className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 transition-colors hover:bg-amber-500/20">
                      <MessageSquareWarning className="size-3.5" /> Request Changes
                    </button>
                    <button onClick={() => { setEvtReject({ id: e.id, mode: 'reject' }); setEvtReason(''); }} disabled={evtAction === e.id}
                      className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 transition-colors hover:bg-red-500/20">
                      <Flag className="size-3.5" /> Reject
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* Org reject modal */}
      {rejectId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 text-base font-bold text-foreground">Reject request</h3>
            <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={4}
              placeholder="Reason (sent to the applicant)"
              className="w-full resize-none rounded-lg border border-border bg-input px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={() => { setRejectId(null); setRejectReason(''); }} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Cancel</button>
              <button onClick={handleReject} disabled={!rejectReason.trim() || actioning === rejectId}
                className="flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm font-medium text-red-300 hover:bg-red-500/20 disabled:opacity-50">
                {actioning === rejectId && <Loader2 className="size-4 animate-spin" />} Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Event reject / request-changes modal */}
      {evtReject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-5">
            <h3 className="mb-3 text-base font-bold text-foreground">
              {evtReject.mode === 'reject' ? 'Reject event' : 'Request changes'}
            </h3>
            <textarea value={evtReason} onChange={(e) => setEvtReason(e.target.value)} rows={4}
              placeholder={evtReject.mode === 'reject' ? 'Reason for rejection (sent to organizer)' : 'What needs to change before publish?'}
              className="w-full resize-none rounded-lg border border-border bg-input px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
            <div className="mt-3 flex justify-end gap-2">
              <button onClick={() => { setEvtReject(null); setEvtReason(''); }} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Cancel</button>
              <button onClick={handleEvtReject} disabled={!evtReason.trim() || evtAction === evtReject.id}
                className={cn('flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-50',
                  evtReject.mode === 'reject' ? 'border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20' : 'border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20')}>
                {evtAction === evtReject.id && <Loader2 className="size-4 animate-spin" />}
                {evtReject.mode === 'reject' ? 'Confirm Reject' : 'Send Request'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
