import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { SYSTEM_ROLES, ROLE_PERMISSIONS, type SystemRoleKey } from '@/lib/rbac/catalog';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

export interface ManagedRole {
  id: string;
  key: string;
  name: string;
  description?: string;
  isSystem: boolean;
  institutionId?: string;
  priority: number;
  permissions: string[];
}

// ── localStorage-backed stores (survive page reloads + cross-tab) ──────────
// Keyed by institutionId for custom roles, `${institutionId}:${roleKey}` for overrides.
const CUSTOM_ROLES_KEY = 'custom_roles';
const ROLE_OVERRIDES_KEY = 'role_overrides';

function loadCustomRoles(): Record<string, ManagedRole[]> {
  return loadMock<Record<string, ManagedRole[]>>(CUSTOM_ROLES_KEY, {});
}
function saveCustomRoles(data: Record<string, ManagedRole[]>): void {
  saveMock(CUSTOM_ROLES_KEY, data);
}
function loadRoleOverrides(): Record<string, string[]> {
  return loadMock<Record<string, string[]>>(ROLE_OVERRIDES_KEY, {});
}
function saveRoleOverrides(data: Record<string, string[]>): void {
  saveMock(ROLE_OVERRIDES_KEY, data);
}

/**
 * Sync reader — returns custom roles for an institution from localStorage.
 * Used by invitation.service and workspace.ts to resolve custom role permissions
 * without needing an async call.
 */
export function getMockCustomRoles(institutionId: string): ManagedRole[] {
  return loadCustomRoles()[institutionId] ?? [];
}

/** List roles available to an institution: system roles (minus SUPER_ADMIN) + this org's custom roles. */
export async function listRoles(institutionId: string): Promise<ManagedRole[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const overrides = loadRoleOverrides();
    const system: ManagedRole[] = SYSTEM_ROLES
      .filter((r) => r.key !== 'SUPER_ADMIN') // org admins never manage the platform role
      .map((r) => ({
        id: `role-${r.key.toLowerCase()}`,
        key: r.key,
        name: r.name,
        description: r.description,
        isSystem: true,
        priority: r.priority,
        permissions: overrides[`${institutionId}:${r.key}`] ?? ROLE_PERMISSIONS[r.key as SystemRoleKey],
      }));
    const custom = loadCustomRoles()[institutionId] ?? [];
    return [...system, ...custom];
  }
  return api.get<ManagedRole[]>(`/institutions/${institutionId}/roles`);
}

export interface CreateCustomRoleInput {
  institutionId: string;
  name: string;
  description?: string;
  cloneFromKey?: string; // base system role to copy permissions from
}

export async function createCustomRole(input: CreateCustomRoleInput): Promise<ManagedRole> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 450));
    const basePerms = input.cloneFromKey ? ROLE_PERMISSIONS[input.cloneFromKey as SystemRoleKey] ?? [] : ['profile:edit_self'];
    const role: ManagedRole = {
      id: `role-custom-${Date.now()}`,
      key: input.name.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, ''),
      name: input.name,
      description: input.description,
      isSystem: false,
      institutionId: input.institutionId,
      priority: 45,
      permissions: [...basePerms],
    };
    const all = loadCustomRoles();
    const list = all[input.institutionId] ?? [];
    all[input.institutionId] = [...list, role];
    saveCustomRoles(all);
    return role;
  }
  return api.post<ManagedRole>(`/institutions/${input.institutionId}/roles`, input);
}

export async function setRolePermissions(roleId: string, institutionId: string, roleKey: string, isSystem: boolean, permissionKeys: string[]): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    if (isSystem) {
      const overrides = loadRoleOverrides();
      overrides[`${institutionId}:${roleKey}`] = permissionKeys;
      saveRoleOverrides(overrides);
    } else {
      const all = loadCustomRoles();
      const list = all[institutionId] ?? [];
      const role = list.find((r) => r.id === roleId);
      if (role) role.permissions = permissionKeys;
      all[institutionId] = list;
      saveCustomRoles(all);
    }
    return;
  }
  await api.put(`/roles/${roleId}/permissions`, { permissionKeys });
}

export async function deleteCustomRole(roleId: string, institutionId: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const all = loadCustomRoles();
    all[institutionId] = (all[institutionId] ?? []).filter((r) => r.id !== roleId);
    saveCustomRoles(all);
    return;
  }
  await api.delete(`/roles/${roleId}`);
}

export async function assignRole(userId: string, roleId: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 350));
    return;
  }
  await api.patch(`/users/${userId}/role`, { roleId });
}

export async function updateRole(
  roleId: string,
  institutionId: string,
  patch: { name?: string; description?: string },
): Promise<ManagedRole> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const all = loadCustomRoles();
    const list = all[institutionId] ?? [];
    const r = list.find((x) => x.id === roleId);
    if (!r) throw new Error('Role not found or is a system role');
    if (patch.name) r.name = patch.name;
    if (patch.description !== undefined) r.description = patch.description;
    all[institutionId] = list;
    saveCustomRoles(all);
    return r;
  }
  return api.patch<ManagedRole>(`/roles/${roleId}`, patch);
}
