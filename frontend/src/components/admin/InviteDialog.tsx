'use client';

import { useState, useEffect } from 'react';
import { X, Loader2, Copy, CheckCircle2 } from 'lucide-react';
import { createInvitation } from '@/lib/services/invitation.service';
import { isOrgAdminRole } from '@/lib/rbac/catalog';
import { useAuth } from '@/hooks/useAuth';
import type { ManagedRole } from '@/lib/services/roles.service';
import type { Invitation } from '@/lib/types';

interface InviteDialogProps {
  open: boolean;
  onClose: () => void;
  institutionId: string;
  institutionName?: string;
  roles: ManagedRole[];
  /** Lock the role select to a single role (used by the roles hub). */
  lockedRoleId?: string;
  onInvited?: (invite: Invitation) => void;
}

/**
 * Shared "invite someone into a role" dialog. Creates the invitation (which opens
 * an INVITED membership), builds the accept link, and sends the email. Used by
 * both /admin/users and the Roles & Responsibilities hub.
 */
export function InviteDialog({ open, onClose, institutionId, institutionName, roles, lockedRoleId, onInvited }: InviteDialogProps) {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [roleId, setRoleId] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ link: string; delivered: string } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEmail(''); setResult(null); setCopied(false);
    const def = lockedRoleId ?? roles.find((r) => r.key === 'PARTICIPANT')?.id ?? roles[0]?.id ?? '';
    setRoleId(def);
  }, [open, lockedRoleId, roles]);

  const lockedRole = lockedRoleId ? roles.find((r) => r.id === lockedRoleId) : undefined;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const role = roles.find((r) => r.id === roleId);
    if (!email || !role) return;
    setSending(true);
    try {
      const kind = isOrgAdminRole(role.key) ? 'ORG_ADMIN' : 'MEMBER';
      const invite = await createInvitation({
        email, roleId: role.id, roleKey: role.key, roleName: role.name, kind,
        institutionId, institutionName,
        invitedById: user?.id, invitedByName: user?.name,
      });
      const link = `${window.location.origin}/invite/accept?token=${invite.token}`;
      let delivered = 'mock';
      try {
        const res = await fetch('/api/invitations/send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            inviteLink: link,
            kind,
            institutionName,
            roleName:       role.name,
            roleKey:        role.key,
            roleDesc:       role.description,
            invitedByName:  user?.name,
            invitedByEmail: user?.email,
            invitedByRole:  user?.role,
          }),
        });
        delivered = (await res.json())?.delivered ?? 'mock';
      } catch { /* fall back to copyable link */ }
      setResult({ link, delivered });
      onInvited?.(invite);
    } finally {
      setSending(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-foreground">
            Invite {lockedRole ? <>into <span className="text-primary">{lockedRole.name}</span></> : 'Member'}
          </h3>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground"><X className="size-4" /></button>
        </div>

        {result ? (
          <div>
            <div className="flex items-center gap-2 mb-3 text-primary">
              <CheckCircle2 className="size-5" />
              <span className="text-sm font-semibold">
                Invitation created{result.delivered === 'email' ? ' — email sent' : ' (email not configured — share link)'}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-2">Accept link:</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded surface-inset px-2 py-1.5 font-mono text-[11px] text-muted-foreground">{result.link}</code>
              <button onClick={() => { navigator.clipboard.writeText(result.link); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                className="flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-xs text-muted-foreground hover:bg-muted">
                {copied ? <CheckCircle2 className="size-3.5 text-primary" /> : <Copy className="size-3.5" />} {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button onClick={() => setResult(null)} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Invite Another</button>
              <button onClick={onClose} className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white hover:opacity-90">Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="block mono-label-sm text-muted-foreground mb-1.5">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="member@org.edu" required
                className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
            </div>
            <div>
              <label className="block mono-label-sm text-muted-foreground mb-1.5">Role</label>
              {lockedRole ? (
                <div className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-sm text-foreground">{lockedRole.name}{lockedRole.isSystem ? '' : ' (custom)'}</div>
              ) : (
                <select value={roleId} onChange={(e) => setRoleId(e.target.value)}
                  className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20">
                  {roles.map((r) => <option key={r.id} value={r.id}>{r.name}{r.isSystem ? '' : ' (custom)'}</option>)}
                </select>
              )}
              <p className="mt-1 text-[11px] text-muted-foreground">They&apos;ll set a username + password via the emailed link; you&apos;ll be notified when they join.</p>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted">Cancel</button>
              <button type="submit" disabled={sending || !email || !roleId}
                className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-50 transition-all">
                {sending && <Loader2 className="size-4 animate-spin" />} Send Invite
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
