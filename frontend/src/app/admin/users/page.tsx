'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Trash2, ChevronDown, Loader2, UserPlus } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { Can } from '@/components/auth/Can';
import { InviteDialog } from '@/components/admin/InviteDialog';
import { usePermissions } from '@/hooks/usePermissions';
import { getUsers, changeUserRole, deleteUser } from '@/lib/services/admin.service';
import { listRoles, type ManagedRole } from '@/lib/services/roles.service';
import { toast } from '@/store/toastStore';
import { formatDate } from '@/lib/utils';
import { Users } from 'lucide-react';
import type { User, Role } from '@/lib/types';

const ROLES: Role[] = ['PARTICIPANT', 'ORGANIZER', 'JUDGE', 'ADMIN'];

export default function AdminUsersPage() {
  const { institution } = usePermissions();
  const institutionId = institution?.id ?? 'inst-default';
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [changingRole, setChangingRole] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const PAGE_SIZE = 20;

  const [showInvite, setShowInvite] = useState(false);
  const [orgRoles, setOrgRoles] = useState<ManagedRole[]>([]);

  useEffect(() => {
    if (showInvite && orgRoles.length === 0) listRoles(institutionId).then(setOrgRoles);
  }, [showInvite, orgRoles.length, institutionId]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await getUsers({ search, role: roleFilter === 'ALL' ? undefined : roleFilter, page, limit: PAGE_SIZE });
      setUsers(result.data ?? result);
      setTotal(result.total ?? (result.data ?? result).length);
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, page]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  async function handleRoleChange(userId: string, role: Role) {
    setChangingRole(userId);
    try {
      const updated = await changeUserRole(userId, role);
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: updated.role } : u)));
      toast.success('Role updated', `Set to ${role.charAt(0) + role.slice(1).toLowerCase()}.`);
    } catch {
      toast.error('Update failed', 'Could not change the user role.');
    } finally {
      setChangingRole(null);
    }
  }

  async function handleDelete(userId: string) {
    await deleteUser(userId);
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    setTotal((prev) => prev - 1);
    toast.success('User deleted', 'The account and its data were removed.');
  }

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <AppShell>
      <PageHeader
        title="Users"
        description={`${total} total users`}
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Users' }]}
        actions={
          <Can permission="institution:manage_users">
            <button onClick={() => setShowInvite(true)}
              className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all">
              <UserPlus className="size-4" /> Invite Member
            </button>
          </Can>
        }
      />

      {/* Filters */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center max-w-3xl">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name or email..."
            className="w-full rounded-lg border border-border bg-input pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          />
        </div>
        <div className="flex gap-2">
          {['ALL', ...ROLES].map((r) => (
            <button
              key={r}
              onClick={() => { setRoleFilter(r); setPage(1); }}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${roleFilter === r ? 'bg-brand text-white' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
            >
              {r === 'ALL' ? 'All' : r.charAt(0) + r.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingState variant="list" count={8} />
      ) : users.length === 0 ? (
        <EmptyState icon={Users} title="No users found" description="Try adjusting your search or filters." />
      ) : (
        <div className="max-w-4xl">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="hidden sm:grid grid-cols-[1fr_auto_auto_auto_auto] gap-4 px-5 py-3 border-b border-border bg-muted/30 mono-label-sm text-muted-foreground">
              <span>User</span>
              <span>Role</span>
              <span>Verified</span>
              <span>Joined</span>
              <span className="w-8" />
            </div>
            <div className="divide-y divide-border">
              {users.map((u) => (
                <div key={u.id} className="flex flex-col gap-2 px-5 py-3.5 sm:grid sm:grid-cols-[1fr_auto_auto_auto_auto] sm:items-center sm:gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarWithFallback name={u.name} avatarUrl={u.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{u.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                    </div>
                  </div>

                  <div className="relative">
                    {changingRole === u.id ? (
                      <Loader2 className="size-4 animate-spin text-muted-foreground" />
                    ) : (
                      <div className="relative">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value as Role)}
                          className="appearance-none rounded-lg border border-border bg-input pl-3 pr-7 py-1.5 text-xs text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 cursor-pointer"
                        >
                          {ROLES.map((r) => <option key={r} value={r}>{r.charAt(0) + r.slice(1).toLowerCase()}</option>)}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 size-3 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  <span className={`text-xs font-medium ${u.isVerified ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground'}`}>
                    {u.isVerified ? 'Verified' : 'Unverified'}
                  </span>

                  <span className="text-xs text-muted-foreground">{formatDate(u.createdAt)}</span>

                  <ConfirmDialog
                    trigger={
                      <button className="rounded p-1 text-muted-foreground hover:text-red-400 transition-colors">
                        <Trash2 className="size-4" />
                      </button>
                    }
                    title="Delete user?"
                    description={`This will permanently delete ${u.name}'s account and all associated data. This action cannot be undone.`}
                    confirmLabel="Delete"
                    variant="danger"
                    onConfirm={() => handleDelete(u.id)}
                  />
                </div>
              ))}
            </div>
          </div>

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Page {page} of {totalPages}</p>
              <div className="flex gap-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm text-foreground hover:bg-muted disabled:opacity-40 transition-colors">Previous</button>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                  className="rounded-lg border border-border px-3 py-1.5 text-sm text-foreground hover:bg-muted disabled:opacity-40 transition-colors">Next</button>
              </div>
            </div>
          )}
        </div>
      )}

      <InviteDialog
        open={showInvite}
        onClose={() => setShowInvite(false)}
        institutionId={institutionId}
        institutionName={institution?.name}
        roles={orgRoles}
      />
    </AppShell>
  );
}
