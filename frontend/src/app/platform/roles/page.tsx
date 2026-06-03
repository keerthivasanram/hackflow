'use client';

import { useEffect, useState } from 'react';
import { ShieldCheck, Building2, Plus, Loader2, Sparkles, X, Pencil, Trash2 } from 'lucide-react';
import { LoadingState } from '@/components/common/LoadingState';
import { CountUp } from '@/components/common/Counters';
import { toast } from '@/store/toastStore';
import { getOrganizations } from '@/lib/services/org.service';
import { listRoles, createCustomRole, deleteCustomRole, type ManagedRole } from '@/lib/services/roles.service';
import { cn } from '@/lib/utils';
import type { Organization } from '@/lib/types';

const SYSTEM_KEYS = new Set(['SUPER_ADMIN', 'PLATFORM_MODERATOR', 'EVENT_REVIEWER', 'SUPPORT_AGENT', 'SECURITY_ANALYST', 'INSTITUTION_HOD', 'COORDINATOR', 'STAFF', 'FACULTY_JUDGE', 'MENTOR', 'PARTICIPANT', 'SPONSOR']);

export default function PlatformRolesPage() {
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [orgId, setOrgId] = useState<string>('');
  const [roles, setRoles] = useState<ManagedRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  useEffect(() => {
    getOrganizations()
      .then((list) => {
        setOrgs(list);
        if (list[0]) setOrgId(list[0].id);
      })
      .catch(() => setOrgs([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!orgId) return;
    setLoadingRoles(true);
    listRoles(orgId)
      .then(setRoles)
      .catch(() => setRoles([]))
      .finally(() => setLoadingRoles(false));
  }, [orgId]);

  async function refresh() {
    if (!orgId) return;
    const r = await listRoles(orgId);
    setRoles(r);
  }

  const customRoles = roles.filter((r) => !r.isSystem && !SYSTEM_KEYS.has(r.key ?? ''));
  const systemRoles = roles.filter((r) => r.isSystem || SYSTEM_KEYS.has(r.key ?? ''));
  const selectedOrg = orgs.find((o) => o.id === orgId);

  if (loading) return <LoadingState variant="page" />;

  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="absolute inset-0 mesh-hero opacity-60 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
              <ShieldCheck className="size-3" /> Platform · Role Catalog
            </span>
            <h1 className="mt-3 text-display text-3xl sm:text-4xl text-foreground leading-[1.05]">
              Org <span className="text-gradient-electric">roles</span>
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted-foreground">
              Orgs can assign roles to members but can&apos;t create their own. Define custom roles here on their behalf.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:max-w-md">
            <StatTile icon={Building2} label="Organizations" value={orgs.length} />
            <StatTile icon={ShieldCheck} label="Custom roles" value={customRoles.length} />
          </div>
        </div>
      </section>

      {/* Org picker + create */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <label className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Organization</label>
          <select
            value={orgId}
            onChange={(e) => setOrgId(e.target.value)}
            className="rounded-lg border border-border bg-input px-3 py-2 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          >
            {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          disabled={!orgId}
          className="inline-flex items-center justify-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold disabled:opacity-50"
        >
          <Plus className="size-4" /> Create custom role
        </button>
      </div>

      {/* Custom roles section */}
      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <div className="border-b border-border px-5 py-3 flex items-center justify-between">
          <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">
            Custom roles{selectedOrg ? ` for ${selectedOrg.name}` : ''}
          </p>
          <span className="text-xs font-mono text-muted-foreground tabular">{customRoles.length}</span>
        </div>
        {loadingRoles ? (
          <div className="px-5 py-8 text-center"><Loader2 className="size-5 animate-spin mx-auto text-muted-foreground" /></div>
        ) : customRoles.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted-foreground">
            No custom roles for this org. Click <strong className="text-foreground">Create custom role</strong> to add one.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {customRoles.map((r) => (
              <RoleRow key={r.id} role={r} onDeleted={refresh} />
            ))}
          </div>
        )}
      </div>

      {/* System roles section (read-only) */}
      <details className="rounded-xl border border-border bg-card overflow-hidden">
        <summary className="cursor-pointer border-b border-border px-5 py-3 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:bg-muted/40 list-none flex items-center justify-between">
          <span>System roles ({systemRoles.length})</span>
          <span className="text-[11px] font-mono text-muted-foreground">read-only</span>
        </summary>
        <div className="divide-y divide-border">
          {systemRoles.map((r) => (
            <div key={r.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <div>
                <p className="font-bold text-foreground">{r.name}</p>
                <p className="text-xs text-muted-foreground">{r.description}</p>
              </div>
              <span className="text-[10px] font-mono text-muted-foreground tabular flex-shrink-0">{r.permissions?.length ?? 0} perms</span>
            </div>
          ))}
        </div>
      </details>

      {showCreate && (
        <CreateRoleModal
          orgId={orgId}
          onClose={() => setShowCreate(false)}
          onCreated={async () => { setShowCreate(false); await refresh(); }}
        />
      )}
    </div>
  );
}

function StatTile({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card/70 backdrop-blur p-3">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="size-3.5 text-primary" />
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">{label}</p>
      </div>
      <p className="text-display tabular text-2xl text-foreground">
        <CountUp to={value} />
      </p>
    </div>
  );
}

function RoleRow({ role, onDeleted }: { role: ManagedRole; onDeleted: () => void }) {
  const [deleting, setDeleting] = useState(false);
  async function handleDelete() {
    if (!confirm(`Delete role "${role.name}"? Users currently in this role will lose its permissions.`)) return;
    setDeleting(true);
    try {
      await deleteCustomRole(role.id, role.institutionId ?? '');
      toast.success('Role deleted');
      onDeleted();
    } catch (e) {
      toast.error('Could not delete', e instanceof Error ? e.message : undefined);
    } finally {
      setDeleting(false);
    }
  }
  return (
    <div className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/40 transition-colors">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-bold text-foreground truncate">{role.name}</p>
          <span className="text-[10px] font-mono text-muted-foreground tabular">{role.permissions?.length ?? 0} perms</span>
        </div>
        {role.description && <p className="text-xs text-muted-foreground truncate mt-0.5">{role.description}</p>}
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0">
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="inline-flex items-center gap-1 rounded-md border border-red-500/30 bg-red-500/5 px-2 py-1.5 text-[11px] font-bold tracking-wider uppercase text-red-600 hover:bg-red-500/10 transition-colors disabled:opacity-50"
        >
          {deleting ? <Loader2 className="size-3 animate-spin" /> : <Trash2 className="size-3" />} Delete
        </button>
      </div>
    </div>
  );
}

const FIELD = 'w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20';
const LABEL = 'block text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1.5';

function CreateRoleModal({ orgId, onClose, onCreated }: { orgId: string; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [cloneFromKey, setCloneFromKey] = useState('COORDINATOR');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await createCustomRole({
        institutionId: orgId,
        name: name.trim(),
        description: description.trim(),
        cloneFromKey,
      });
      toast.success('Role created');
      onCreated();
    } catch (err) {
      toast.error('Could not create', err instanceof Error ? err.message : undefined);
    } finally { setSaving(false); }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="relative w-full max-w-lg rounded-2xl border border-border bg-card shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-display text-lg text-foreground">New custom role</h2>
          <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors" aria-label="Close">
            <X className="size-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className={LABEL}>Name *</label>
            <input className={FIELD} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Event Lead" autoFocus />
          </div>
          <div>
            <label className={LABEL}>Description</label>
            <textarea rows={2} className={FIELD} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What does this role do?" />
          </div>
          <div>
            <label className={LABEL}>Clone permissions from</label>
            <select className={cn(FIELD)} value={cloneFromKey} onChange={(e) => setCloneFromKey(e.target.value)}>
              <option value="COORDINATOR">Coordinator (event running)</option>
              <option value="STAFF">Staff (day-to-day ops)</option>
              <option value="FACULTY_JUDGE">Judge (scoring only)</option>
              <option value="MENTOR">Mentor (guidance only)</option>
              <option value="PARTICIPANT">Participant (baseline only)</option>
            </select>
            <p className="mt-1 text-[11px] text-muted-foreground">Refine permissions after creating, via /admin/roles in-place edit.</p>
          </div>
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
            <button type="button" onClick={onClose} className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium hover:bg-muted">Cancel</button>
            <button type="submit" disabled={saving || !name.trim()} className="inline-flex items-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold disabled:opacity-50">
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
