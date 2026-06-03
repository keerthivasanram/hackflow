'use client';

import { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  Save, Plus, Search, Loader2, X, UserPlus, Users, Mail, Copy,
  CheckCircle2, Clock, Trash2, Globe, Building2, Trophy, FileText, Gavel,
  Megaphone, BarChart2, GraduationCap, UserCircle, Pencil, Check, Puzzle,
  ShieldCheck, ArrowRight, ArrowLeft, Lock,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { Can } from '@/components/auth/Can';
import { InviteDialog } from '@/components/admin/InviteDialog';
import { usePermissions } from '@/hooks/usePermissions';
import { PERMISSIONS, type PermissionCategory } from '@/lib/rbac/catalog';
import {
  listRoles, createCustomRole, setRolePermissions, updateRole, type ManagedRole,
} from '@/lib/services/roles.service';
import { getRoleMembers } from '@/lib/services/membership.service';
import { listInvitations, revokeInvitation } from '@/lib/services/invitation.service';
import { toast } from '@/store/toastStore';
import { cn, timeAgo } from '@/lib/utils';
import type { OrganizationMembership, Invitation } from '@/lib/types';

type PermissionDef = (typeof PERMISSIONS)[number];

// ─── Category visual config ────────────────────────────────────────
const CATEGORY_ICONS: Record<string, React.ElementType> = {
  Platform: Globe, Institution: Building2, Events: Trophy, Teams: Users,
  Submissions: FileText, Judging: Gavel, Challenges: Puzzle,
  Announcements: Megaphone, Reports: BarChart2, Mentor: GraduationCap, Self: UserCircle,
};
const CATEGORY_COLORS: Record<string, string> = {
  Platform: 'text-purple-400 bg-purple-500/10',
  Institution: 'text-blue-400 bg-blue-500/10',
  Events: 'text-amber-400 bg-amber-500/10',
  Teams: 'text-primary bg-primary/10',
  Submissions: 'text-sky-400 bg-sky-500/10',
  Judging: 'text-red-400 bg-red-500/10',
  Challenges: 'text-pink-400 bg-pink-500/10',
  Announcements: 'text-orange-400 bg-orange-500/10',
  Reports: 'text-indigo-400 bg-indigo-500/10',
  Mentor: 'text-teal-400 bg-teal-500/10',
  Self: 'text-muted-foreground bg-muted',
};

// ─── Tri-state category checkbox ───────────────────────────────────
function CategoryCheckbox({ state, disabled, onChange }: {
  state: 'all' | 'partial' | 'none'; disabled: boolean; onChange: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (ref.current) ref.current.indeterminate = state === 'partial'; }, [state]);
  return (
    <input ref={ref} type="checkbox" checked={state === 'all'} onChange={onChange} disabled={disabled}
      className="size-4 flex-shrink-0 rounded border-border accent-indigo-500 cursor-pointer disabled:cursor-not-allowed" />
  );
}

// ─── Permission picker (reused in editor + creator) ────────────────
interface PermPickerProps {
  perms: Set<string>;
  readOnly: boolean;
  search: string;
  onToggle: (key: string) => void;
  onToggleCategory: (cat: PermissionCategory) => void;
}
function PermissionPicker({ perms, readOnly, search, onToggle, onToggleCategory }: PermPickerProps) {
  const categories = useMemo(() => {
    const map = new Map<PermissionCategory, PermissionDef[]>();
    for (const p of PERMISSIONS) {
      if (search && !p.key.toLowerCase().includes(search.toLowerCase()) && !p.name.toLowerCase().includes(search.toLowerCase())) continue;
      if (!map.has(p.category)) map.set(p.category, []);
      map.get(p.category)!.push(p);
    }
    return map;
  }, [search]);

  function catState(cat: PermissionCategory): 'all' | 'partial' | 'none' {
    const list = categories.get(cat) ?? [];
    if (!list.length) return 'none';
    const n = list.filter((p) => perms.has(p.key)).length;
    return n === list.length ? 'all' : n === 0 ? 'none' : 'partial';
  }

  return (
    <div className="space-y-2">
      {Array.from(categories.entries()).map(([category, list]) => {
        const state = catState(category);
        const CatIcon = CATEGORY_ICONS[category] ?? ShieldCheck;
        const colorCls = CATEGORY_COLORS[category] ?? 'text-muted-foreground bg-muted';
        const granted = list.filter((p) => perms.has(p.key)).length;
        return (
          <div key={category} className={cn('rounded-xl border overflow-hidden', state === 'all' ? 'border-primary/30' : 'border-border')}>
            {/* Category header */}
            <div className={cn('flex items-center justify-between gap-3 px-4 py-3', state === 'all' && 'bg-primary/5')}>
              <div className="flex items-center gap-2.5">
                <CategoryCheckbox state={state} disabled={readOnly} onChange={() => onToggleCategory(category)} />
                <div className={cn('flex size-6 items-center justify-center rounded-md flex-shrink-0', colorCls)}>
                  <CatIcon className="size-3.5" />
                </div>
                <span className="text-xs font-bold text-foreground">{category}</span>
                <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground tabular-nums">{list.length}</span>
              </div>
              <span className={cn('text-[10px] font-semibold tabular-nums flex-shrink-0',
                state === 'all' ? 'text-primary' : state === 'partial' ? 'text-amber-400' : 'text-muted-foreground')}>
                {granted} / {list.length}
              </span>
            </div>
            <div className={cn('h-px', state === 'all' ? 'bg-primary/20' : 'bg-border')} />
            {/* Permission items */}
            <div className="p-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
              {list.map((p) => {
                const on = perms.has(p.key);
                return (
                  <label key={p.key} className={cn(
                    'flex items-start gap-2.5 rounded-lg border p-2.5 transition-all',
                    on ? 'border-primary/25 bg-primary/10 hover:bg-primary/15'
                      : 'border-transparent hover:border-border hover:bg-muted/50',
                    readOnly ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
                  )}>
                    <input type="checkbox" checked={on} onChange={() => onToggle(p.key)} disabled={readOnly}
                      className="mt-0.5 size-3.5 flex-shrink-0 rounded border-border accent-indigo-500 cursor-pointer disabled:cursor-not-allowed" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-semibold text-foreground">{p.name}</span>
                        <code className="rounded surface-inset px-1 py-px text-[9px] font-mono text-muted-foreground">{p.key}</code>
                      </div>
                      <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">{p.description}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Create Role Modal (GitHub token style) ─────────────────────────
interface CreateRoleModalProps {
  onClose: () => void;
  onCreated: (role: ManagedRole) => void;
  institutionId: string;
}
function CreateRoleModal({ onClose, onCreated, institutionId }: CreateRoleModalProps) {
  const [step, setStep] = useState<'details' | 'permissions'>('details');
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [perms, setPerms] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');

  const allCategories = useMemo(() => {
    const map = new Map<PermissionCategory, PermissionDef[]>();
    for (const p of PERMISSIONS) { if (!map.has(p.category)) map.set(p.category, []); map.get(p.category)!.push(p); }
    return map;
  }, []);

  function toggle(key: string) {
    setPerms((prev) => { const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n; });
  }

  function toggleCategory(cat: PermissionCategory) {
    const list = allCategories.get(cat) ?? [];
    const allOn = list.every((p) => perms.has(p.key));
    setPerms((prev) => {
      const n = new Set(prev);
      allOn ? list.forEach((p) => n.delete(p.key)) : list.forEach((p) => n.add(p.key));
      return n;
    });
  }

  async function handleCreate() {
    if (!name.trim()) return;
    setCreating(true); setError('');
    try {
      // Create role, then immediately set its permissions.
      const role = await createCustomRole({ institutionId, name: name.trim(), description: desc || undefined });
      if (perms.size > 0) {
        await setRolePermissions(role.id, institutionId, role.key, false, Array.from(perms));
        role.permissions = Array.from(perms);
      }
      onCreated(role);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create role.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] rounded-2xl border border-border bg-card flex flex-col overflow-hidden">
        {/* Modal header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <ShieldCheck className="size-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Create Role</h3>
              <p className="text-[10px] text-muted-foreground">
                {step === 'details' ? 'Name and describe the role' : 'Select what this role can do'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Step indicator */}
            <div className="flex items-center gap-1.5">
              <div className={cn('size-2 rounded-full', step === 'details' ? 'bg-primary' : 'bg-primary')} />
              <div className={cn('h-px w-6', step === 'permissions' ? 'bg-primary' : 'bg-border')} />
              <div className={cn('size-2 rounded-full', step === 'permissions' ? 'bg-primary' : 'bg-border')} />
            </div>
            <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
              <X className="size-4" />
            </button>
          </div>
        </div>

        {/* Step 1 — Details */}
        {step === 'details' && (
          <div className="flex-1 px-6 py-6 space-y-4 overflow-y-auto">
            <div>
              <label className="block mono-label-sm text-muted-foreground mb-2">Role Name <span className="text-red-400">*</span></label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Event Lead, Jury Head, Campus Rep…"
                autoFocus
                className="w-full rounded-lg border border-border bg-input px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
              />
              <p className="mt-1 text-[11px] text-muted-foreground">Give it a clear, action-oriented name.</p>
            </div>
            <div>
              <label className="block mono-label-sm text-muted-foreground mb-2">Description</label>
              <textarea
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                placeholder="What does this role do? Who holds it?"
                rows={3}
                className="w-full resize-none rounded-lg border border-border bg-input px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
              />
            </div>
            {/* Quick scope preview */}
            <div className="rounded-xl border border-border bg-muted/20 p-4">
              <p className="mono-label-sm text-muted-foreground mb-2.5">Scope preview</p>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Map(PERMISSIONS.map(p => [p.category, p])).keys()).map((cat) => {
                  const CatIcon = CATEGORY_ICONS[cat] ?? ShieldCheck;
                  const colorCls = CATEGORY_COLORS[cat] ?? 'text-muted-foreground bg-muted';
                  return (
                    <div key={cat} className={cn('flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium', colorCls)}>
                      <CatIcon className="size-3" /> {cat}
                    </div>
                  );
                })}
              </div>
              <p className="mt-2.5 text-[10px] text-muted-foreground">You&apos;ll select individual permissions in the next step.</p>
            </div>
          </div>
        )}

        {/* Step 2 — Permission picker */}
        {step === 'permissions' && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="px-6 py-3 border-b border-border flex items-center justify-between gap-3 flex-shrink-0">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{perms.size}</span> of {PERMISSIONS.length} permissions selected
              </p>
              <div className="relative w-52">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter permissions…"
                  className="w-full rounded-lg border border-border bg-input pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4">
              <PermissionPicker perms={perms} readOnly={false} search={search}
                onToggle={toggle} onToggleCategory={toggleCategory} />
            </div>
          </div>
        )}

        {/* Modal footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-border flex-shrink-0 bg-card">
          {error && <p className="text-xs text-red-400 flex-1">{error}</p>}
          <div className="flex items-center gap-2 ml-auto">
            {step === 'details' ? (
              <>
                <button onClick={onClose} className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors">
                  Cancel
                </button>
                <button onClick={() => setStep('permissions')} disabled={!name.trim()}
                  className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all">
                  Select Permissions <ArrowRight className="size-3.5" />
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setStep('details')} className="flex items-center gap-1.5 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors">
                  <ArrowLeft className="size-3.5" /> Back
                </button>
                <button onClick={handleCreate} disabled={creating}
                  className="flex items-center gap-1.5 rounded-lg bg-brand px-5 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all">
                  {creating ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                  Create Role
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// Main page
// ═══════════════════════════════════════════════════════════════════
export default function RolesAdminPage() {
  const { institution, can } = usePermissions();
  const institutionId = institution?.id ?? 'inst-default';

  const [allRoles, setAllRoles] = useState<ManagedRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [perms, setPerms] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  // Inline meta editing
  const [draftName, setDraftName] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [editingMeta, setEditingMeta] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);

  // People + invites
  const [members, setMembers] = useState<OrganizationMembership[]>([]);
  const [pending, setPending] = useState<Invitation[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  // Creator modal
  const [showCreate, setShowCreate] = useState(false);

  // Only show custom roles — system roles are internal, not user-managed
  const roles = allRoles.filter((r) => !r.isSystem);

  useEffect(() => {
    listRoles(institutionId).then((rs) => {
      setAllRoles(rs);
      const first = rs.find((r) => !r.isSystem);
      if (first) { setSelectedId(first.id); setPerms(new Set(first.permissions)); }
    }).finally(() => setLoading(false));
  }, [institutionId]);

  const selected = roles.find((r) => r.id === selectedId);

  useEffect(() => {
    if (selected) { setDraftName(selected.name); setDraftDesc(selected.description ?? ''); }
    setEditingMeta(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  const refreshPeople = useCallback(() => {
    if (!selected) return;
    setPeopleLoading(true);
    Promise.all([getRoleMembers(institutionId, selected.key), listInvitations(institutionId)])
      .then(([mem, invites]) => {
        setMembers(mem);
        setPending(invites.filter((i) =>
          (i.roleId === selected.id || i.roleKey === selected.key) && i.status !== 'EXPIRED',
        ));
      })
      .finally(() => setPeopleLoading(false));
  }, [institutionId, selected]);

  useEffect(() => {
    refreshPeople();
    window.addEventListener('focus', refreshPeople);
    return () => window.removeEventListener('focus', refreshPeople);
  }, [refreshPeople]);

  function selectRole(role: ManagedRole) {
    setSelectedId(role.id); setPerms(new Set(role.permissions)); setDirty(false);
  }

  function toggle(key: string) {
    setPerms((prev) => { const n = new Set(prev); n.has(key) ? n.delete(key) : n.add(key); return n; });
    setDirty(true);
  }

  function toggleCategory(cat: PermissionCategory) {
    // Build category list inline (all perms, no search filter in the editor)
    const list = PERMISSIONS.filter((p) => p.category === cat);
    const allOn = list.every((p) => perms.has(p.key));
    setPerms((prev) => {
      const n = new Set(prev);
      allOn ? list.forEach((p) => n.delete(p.key)) : list.forEach((p) => n.add(p.key));
      return n;
    });
    setDirty(true);
  }

  async function handleSave() {
    if (!selected) return;
    setSaving(true);
    try {
      await setRolePermissions(selected.id, institutionId, selected.key, false, Array.from(perms));
      setAllRoles((rs) => rs.map((r) => r.id === selected.id ? { ...r, permissions: Array.from(perms) } : r));
      setDirty(false);
      toast.success('Permissions saved', `Updated "${selected.name}".`);
    } catch {
      toast.error('Save failed', 'Could not update permissions. Try again.');
    } finally { setSaving(false); }
  }

  function handleDiscard() {
    if (selected) setPerms(new Set(selected.permissions));
    setDirty(false);
  }

  async function handleSaveMeta() {
    if (!selected || !draftName.trim()) return;
    setSavingMeta(true);
    try {
      const updated = await updateRole(selected.id, institutionId, { name: draftName.trim(), description: draftDesc });
      setAllRoles((rs) => rs.map((r) => r.id === updated.id ? updated : r));
      setEditingMeta(false);
    } finally { setSavingMeta(false); }
  }

  async function handleRevoke(id: string) {
    await revokeInvitation(id);
    setPending((ps) => ps.filter((p) => p.id !== id));
    toast.info('Invitation revoked', 'The invite link is no longer valid.');
  }

  function copyLink(token: string) {
    navigator.clipboard.writeText(`${window.location.origin}/invite/accept?token=${token}`);
    setCopiedToken(token); setTimeout(() => setCopiedToken(null), 1500);
  }

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;

  return (
    <AppShell>
      <PageHeader
        title="Roles"
        description={institution ? `Assign and configure roles for ${institution.name}` : 'Assign and configure roles'}
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Roles' }]}
        actions={
          <Can permission="institution:create_custom_role">
            <button onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all">
              <Plus className="size-4" /> Create Role
            </button>
          </Can>
        }
      />

      {!can('institution:create_custom_role') && (
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/[0.04] px-4 py-3 text-sm">
          <ShieldCheck className="size-4 mt-0.5 flex-shrink-0 text-primary" />
          <div>
            <p className="font-bold text-foreground">Custom roles are managed by the platform team.</p>
            <p className="mt-0.5 text-muted-foreground">
              You can assign existing roles to members. To request a new custom role for your institution, contact platform support.
            </p>
          </div>
        </div>
      )}

      {roles.length === 0 ? (
        /* ── Empty state ─────────────────────────────────────────── */
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="mb-5 flex size-20 items-center justify-center rounded-2xl border border-dashed border-primary/30 bg-primary/5">
            <ShieldCheck className="size-9 text-primary/60" />
          </div>
          <h3 className="text-lg font-bold text-foreground mb-2">No roles yet</h3>
          <p className="text-sm text-muted-foreground mb-6 max-w-sm leading-relaxed">
            Create your first role — like a GitHub token, pick a name and select exactly which permissions it gets. Then invite people into it.
          </p>
          <Can permission="institution:create_custom_role">
            <button onClick={() => setShowCreate(true)}
              className="flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all">
              <Plus className="size-4" /> Create Your First Role
            </button>
          </Can>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[240px_1fr]">
          {/* ── Left panel ─────────────────────────────────────────── */}
          <aside className="rounded-xl border border-border bg-card overflow-hidden self-start lg:sticky lg:top-4">
            <div className="px-4 py-2.5 border-b border-border flex items-center justify-between">
              <p className="mono-label-sm text-muted-foreground">Roles <span className="text-muted-foreground">({roles.length})</span></p>
            </div>
            <div className="p-1.5 space-y-0.5">
              {roles.map((r) => {
                const active = r.id === selectedId;
                return (
                  <button key={r.id} onClick={() => selectRole(r)}
                    className={cn('w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition-colors border-l-2',
                      active ? 'bg-primary/10 border-l-primary' : 'border-l-transparent hover:bg-muted')}>
                    <div className="min-w-0 flex-1">
                      <p className={cn('text-xs font-semibold', active ? 'text-primary' : 'text-foreground')}>{r.name}</p>
                      <p className="text-[10px] text-muted-foreground truncate mt-0.5 leading-snug">{r.description}</p>
                    </div>
                    <span className={cn('flex-shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold tabular-nums',
                      active ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground')}>
                      {r.permissions.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* ── Role detail ─────────────────────────────────────────── */}
          {selected ? (
            <div className="space-y-4">
              {/* Role header */}
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    {editingMeta ? (
                      <div className="space-y-2">
                        <input value={draftName} onChange={(e) => setDraftName(e.target.value)} autoFocus
                          className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm font-bold text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                        <input value={draftDesc} onChange={(e) => setDraftDesc(e.target.value)} placeholder="Description"
                          className="w-full rounded-lg border border-border bg-input px-3 py-2 text-xs text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                        <div className="flex gap-2 pt-1">
                          <button onClick={handleSaveMeta} disabled={savingMeta || !draftName.trim()}
                            className="flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-bold text-white hover:opacity-90 disabled:opacity-50 transition-colors">
                            {savingMeta ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />} Save
                          </button>
                          <button onClick={() => { setEditingMeta(false); setDraftName(selected.name); setDraftDesc(selected.description ?? ''); }}
                            className="rounded-lg border border-border px-3 py-1.5 text-xs text-muted-foreground hover:bg-muted transition-colors">
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h2 className="text-base font-bold text-foreground">{selected.name}</h2>
                          <button onClick={() => setEditingMeta(true)} title="Edit name & description"
                            className="rounded-md p-1 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
                            <Pencil className="size-3" />
                          </button>
                        </div>
                        <p className="text-xs text-muted-foreground">{selected.description || <span className="italic text-muted-foreground">No description</span>}</p>
                      </div>
                    )}
                  </div>
                  {!editingMeta && (
                    <Can permission="institution:manage_users">
                      <button onClick={() => setShowInvite(true)}
                        className="flex-shrink-0 flex items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/20 transition-colors">
                        <UserPlus className="size-3.5" /> Invite
                      </button>
                    </Can>
                  )}
                </div>
                {/* Responsibilities summary */}
                <div className="mt-4 pt-4 border-t border-border">
                  <p className="mono-label-sm text-muted-foreground mb-2">
                    <strong className="text-foreground">{perms.size}</strong> permissions selected
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {perms.size === 0 ? (
                      <span className="text-[10px] text-muted-foreground">No permissions yet — edit below.</span>
                    ) : (
                      Array.from(
                        PERMISSIONS.reduce((acc, p) => {
                          if (perms.has(p.key)) acc.set(p.category, (acc.get(p.category) ?? 0) + 1);
                          return acc;
                        }, new Map<string, number>())
                      ).sort((a, b) => b[1] - a[1]).map(([cat, n]) => {
                        const Icon = CATEGORY_ICONS[cat] ?? ShieldCheck;
                        return (
                          <span key={cat} className="flex items-center gap-1 rounded-md border border-border surface-inset px-2 py-1 text-[10px] text-foreground">
                            <Icon className="size-2.5 opacity-60" /> {cat}
                            <span className="font-bold text-primary tabular-nums ml-0.5">{n}</span>
                          </span>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* People + Invites */}
              <div className="grid gap-4 md:grid-cols-2">
                <section className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="size-3.5 text-primary" />
                    <h3 className="text-xs font-bold text-foreground">People in this role</h3>
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground tabular-nums">{members.length}</span>
                  </div>
                  {peopleLoading ? (
                    <div className="flex justify-center py-6"><Loader2 className="size-4 animate-spin text-muted-foreground" /></div>
                  ) : members.length === 0 ? (
                    <p className="py-5 text-center text-[11px] text-muted-foreground">No one yet. Invite someone with the button above.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {members.map((m) => (
                        <div key={m.id} className="flex items-center gap-2.5 rounded-lg bg-muted/30 px-3 py-2">
                          <AvatarWithFallback name={m.userName ?? m.userEmail ?? '?'} avatarUrl={m.userAvatarUrl} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-foreground truncate">{m.userName ?? '—'}</p>
                            <p className="text-[10px] text-muted-foreground truncate">{m.userEmail}</p>
                          </div>
                          <span className="rounded-full border border-primary/30 bg-primary/10 px-1.5 py-0.5 text-[8px] font-bold uppercase text-primary tracking-wider">Active</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Mail className="size-3.5 text-amber-400" />
                    <h3 className="text-xs font-bold text-foreground">Pending invitations</h3>
                    <span className="rounded-full bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground tabular-nums">{pending.length}</span>
                  </div>
                  {pending.length === 0 ? (
                    <p className="py-5 text-center text-[11px] text-muted-foreground">No outstanding invitations.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {pending.map((inv) => {
                        const accepted = inv.status === 'ACCEPTED';
                        return (
                          <div key={inv.id} className="flex items-center gap-2 rounded-lg border border-border surface-inset p-2.5">
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-medium text-foreground truncate">{inv.email}</p>
                              <p className="text-[10px] text-muted-foreground">{timeAgo(inv.createdAt)}</p>
                            </div>
                            <span className={cn('flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider',
                              accepted ? 'border-primary/30 bg-primary/10 text-primary' : 'border-amber-500/30 bg-amber-500/10 text-amber-300')}>
                              {accepted ? <CheckCircle2 className="size-2.5" /> : <Clock className="size-2.5" />}{inv.status}
                            </span>
                            {!accepted && (
                              <>
                                <button onClick={() => copyLink(inv.token)} title="Copy link"
                                  className="btn-copy p-1.5">
                                  {copiedToken === inv.token ? <CheckCircle2 className="size-3" /> : <Copy className="size-3" />}
                                </button>
                                <button onClick={() => handleRevoke(inv.id)} title="Revoke"
                                  className="rounded border border-border p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-300 transition-colors">
                                  <Trash2 className="size-3" />
                                </button>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>

              {/* Permission editor */}
              <div className="rounded-xl border border-border bg-card px-5 py-4">
                <div className="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">
                      Permissions <span className="text-xs font-normal text-muted-foreground">({perms.size} / {PERMISSIONS.length})</span>
                    </h3>
                    <p className="text-[10px] text-muted-foreground mt-0.5">Click a category checkbox to grant all at once, or toggle individually.</p>
                  </div>
                  <div className="relative w-52 flex-shrink-0">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search permissions…"
                      className="w-full rounded-lg border border-border bg-input pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20" />
                  </div>
                </div>
                <PermissionPicker perms={perms} readOnly={false} search={search}
                  onToggle={toggle} onToggleCategory={toggleCategory} />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center rounded-xl border border-dashed border-border">
              <Lock className="size-8 text-muted-foreground mb-3" />
              <p className="text-sm text-muted-foreground">Select a role from the left to view and edit it</p>
            </div>
          )}
        </div>
      )}

      {/* Floating save bar */}
      {dirty && (
        <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 flex items-center gap-3 rounded-2xl border border-primary/30 bg-card/95 px-6 py-3 shadow-2xl shadow-black/50 backdrop-blur-md">
          <div className="size-2 rounded-full bg-amber-400 animate-pulse" />
          <span className="text-xs font-medium text-foreground">Unsaved changes</span>
          <button onClick={handleDiscard} className="rounded-lg border border-border px-4 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted transition-colors">
            Discard
          </button>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-1.5 text-xs font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all">
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />} Save Changes
          </button>
        </div>
      )}

      {/* Invite dialog */}
      {selected && (
        <InviteDialog open={showInvite} onClose={() => setShowInvite(false)}
          institutionId={institutionId} institutionName={institution?.name}
          roles={allRoles} lockedRoleId={selected.id} onInvited={refreshPeople} />
      )}

      {/* Create role modal */}
      {showCreate && (
        <CreateRoleModal
          institutionId={institutionId}
          onClose={() => setShowCreate(false)}
          onCreated={(role) => {
            setAllRoles((rs) => [...rs, role]);
            selectRole(role);
            setShowCreate(false);
            toast.success('Role created', `"${role.name}" is ready — invite people into it.`);
          }}
        />
      )}
    </AppShell>
  );
}
