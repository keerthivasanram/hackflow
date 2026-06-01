'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Building2, Users, CalendarDays, Loader2, Ban, Play, BadgeCheck, ShieldQuestion, ShieldCheck,
} from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import {
  getOrganizations, setOrganizationStatus, verifyOrganization, setTrustScore,
} from '@/lib/services/org.service';
import { recordAudit } from '@/lib/services/platform.service';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import type { Organization, InstitutionStatus } from '@/lib/types';

const STATUS_CLS: Record<InstitutionStatus, string> = {
  PENDING_SETUP: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  ACTIVE: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  SUSPENDED: 'bg-red-500/10 text-red-300 border-red-500/30',
};

type StatusFilter = InstitutionStatus | 'ALL';

function trustTone(score: number) {
  if (score >= 75) return 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10';
  if (score >= 45) return 'text-amber-300 border-amber-500/30 bg-amber-500/10';
  return 'text-red-300 border-red-500/30 bg-red-500/10';
}

export default function OrganizationsPage() {
  const { user } = useAuth();
  const actor = user?.name ?? 'Platform Owner';
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState<StatusFilter>('ALL');

  useEffect(() => {
    getOrganizations().then(setOrgs).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(
    () => (filter === 'ALL' ? orgs : orgs.filter((o) => o.status === filter)),
    [orgs, filter],
  );

  async function toggleStatus(org: Organization) {
    const next: InstitutionStatus = org.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED';
    setBusy(org.id + ':status');
    try {
      await setOrganizationStatus(org.id, next);
      setOrgs((os) => os.map((o) => (o.id === org.id ? { ...o, status: next } : o)));
      recordAudit(actor, next === 'SUSPENDED' ? 'Suspended organization' : 'Reactivated organization', 'ORGANIZATION', org.name);
    } finally {
      setBusy(null);
    }
  }

  async function toggleVerify(org: Organization) {
    const next = !org.verified;
    setBusy(org.id + ':verify');
    try {
      await verifyOrganization(org.id, next);
      setOrgs((os) => os.map((o) => (o.id === org.id ? { ...o, verified: next } : o)));
      recordAudit(actor, next ? 'Verified organization' : 'Removed verification', 'ORGANIZATION', org.name);
    } finally {
      setBusy(null);
    }
  }

  async function bumpTrust(org: Organization, delta: number) {
    const next = Math.max(0, Math.min(100, (org.trustScore ?? 50) + delta));
    setBusy(org.id + ':trust');
    try {
      await setTrustScore(org.id, next);
      setOrgs((os) => os.map((o) => (o.id === org.id ? { ...o, trustScore: next } : o)));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// GOVERNANCE</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Organizations</h1>
        <p className="mt-1 text-sm text-slate-400">Every institution on the platform — verification, trust score, and access control.</p>
      </div>

      {/* Status filter */}
      <div className="flex gap-2">
        {(['ALL', 'ACTIVE', 'PENDING_SETUP', 'SUSPENDED'] as const).map((s) => (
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
        <EmptyState icon={Building2} title="No organizations" description="Organizations will appear here once approved." />
      ) : (
        <div className="space-y-3">
          {filtered.map((org) => {
            const score = org.trustScore ?? 50;
            return (
              <div key={org.id} className="rounded-xl border border-border bg-card p-4">
                <div className="flex items-start gap-4">
                  <div className="flex size-10 flex-shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400">
                    <Building2 className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-foreground">{org.name}</p>
                      {org.verified ? (
                        <span className="flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 mono-label-sm text-emerald-300">
                          <BadgeCheck className="size-3" /> VERIFIED
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 rounded-md border border-slate-600/40 bg-slate-500/10 px-1.5 py-0.5 mono-label-sm text-slate-400">
                          <ShieldQuestion className="size-3" /> UNVERIFIED
                        </span>
                      )}
                      <span className={cn('rounded-md border px-2 py-0.5 mono-label-sm', STATUS_CLS[org.status])}>{org.status.replace('_', ' ')}</span>
                      <span className="mono-label-sm text-slate-500">{org.type}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-0.5 text-xs text-slate-400">
                      {org.hodName && <span>Admin: {org.hodName}</span>}
                      <span className="flex items-center gap-1"><Users className="size-3.5" />{(org.userCount ?? 0).toLocaleString()} users</span>
                      <span className="flex items-center gap-1"><CalendarDays className="size-3.5" />{org.eventCount ?? 0} events</span>
                      {org.domain && <span className="text-slate-600">{org.domain}</span>}
                    </div>

                    {/* Trust score */}
                    <div className="mt-3 flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className="mono-label-sm text-slate-500">TRUST</span>
                        <span className={cn('rounded-md border px-2 py-0.5 text-xs font-bold tabular-nums', trustTone(score))}>{score}</span>
                      </div>
                      <div className="h-1.5 w-32 overflow-hidden rounded-full bg-muted">
                        <div className={cn('h-full rounded-full', score >= 75 ? 'bg-emerald-400' : score >= 45 ? 'bg-amber-400' : 'bg-red-400')} style={{ width: `${score}%` }} />
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => bumpTrust(org, -5)} disabled={busy === org.id + ':trust'}
                          className="rounded border border-border px-1.5 text-xs text-slate-400 hover:bg-muted disabled:opacity-50">−5</button>
                        <button onClick={() => bumpTrust(org, +5)} disabled={busy === org.id + ':trust'}
                          className="rounded border border-border px-1.5 text-xs text-slate-400 hover:bg-muted disabled:opacity-50">+5</button>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-shrink-0 flex-col gap-2">
                    <button onClick={() => toggleVerify(org)} disabled={busy === org.id + ':verify'}
                      className={cn('flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50',
                        org.verified ? 'border-slate-600/40 bg-slate-500/10 text-slate-300 hover:bg-slate-500/20' : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20')}>
                      {busy === org.id + ':verify' ? <Loader2 className="size-3.5 animate-spin" /> : <ShieldCheck className="size-3.5" />}
                      {org.verified ? 'Unverify' : 'Verify'}
                    </button>
                    {org.status !== 'PENDING_SETUP' && (
                      <button onClick={() => toggleStatus(org)} disabled={busy === org.id + ':status'}
                        className={cn('flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors disabled:opacity-50',
                          org.status === 'SUSPENDED'
                            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20'
                            : 'border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20')}>
                        {busy === org.id + ':status' ? <Loader2 className="size-3.5 animate-spin" /> : org.status === 'SUSPENDED' ? <Play className="size-3.5" /> : <Ban className="size-3.5" />}
                        {org.status === 'SUSPENDED' ? 'Reactivate' : 'Suspend'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
