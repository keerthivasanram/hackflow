import { ROLE_PERMISSIONS, SYSTEM_ROLES, type SystemRoleKey } from './catalog';
import { getMockCustomRoles } from '../services/roles.service';
import type { OrganizationMembership, UserRole, Institution } from '@/lib/types';

/**
 * Active-workspace resolution for the Identity → Membership → Role model.
 *
 * A user may hold many memberships; the "active" one determines the
 * institution/role/permissions their UI is scoped to. In Phase 1 the legacy
 * `user.institution`/`roleRef`/`permissions` fields are kept populated (derived
 * here) so existing code keeps working; a workspace switcher arrives in Phase 2.
 */

/**
 * Permission set for a role key.
 * - System roles: resolved from the static catalog.
 * - Custom roles: looked up from the persisted localStorage store when
 *   `institutionId` is provided.  Falls back to base participant permissions
 *   only when the role truly cannot be found.
 */
export function permissionsForRoleKey(roleKey: string, institutionId?: string): string[] {
  if (roleKey in ROLE_PERMISSIONS) return ROLE_PERMISSIONS[roleKey as SystemRoleKey];
  // Custom roles — look up by key in the institution's persisted role store
  if (institutionId) {
    const custom = getMockCustomRoles(institutionId).find((r) => r.key === roleKey);
    if (custom) return custom.permissions;
  }
  // Fallback: base participant permissions
  return ['profile:edit_self', 'team:create', 'team:join', 'event:register'];
}

function roleLevel(roleKey: string): number {
  return SYSTEM_ROLES.find((r) => r.key === roleKey)?.priority ?? 0;
}

/** Pick the user's current workspace: the highest-authority ACTIVE membership. */
export function resolveActiveMembership(memberships?: OrganizationMembership[]): OrganizationMembership | null {
  const active = (memberships ?? []).filter((m) => m.status === 'ACTIVE');
  if (active.length === 0) return null;
  return [...active].sort((a, b) => roleLevel(b.roleKey) - roleLevel(a.roleKey))[0];
}

export function membershipToRoleRef(m: OrganizationMembership): UserRole {
  return {
    id: m.roleId,
    key: m.roleKey,
    name: m.roleName ?? m.roleKey,
    isSystem: m.roleKey in ROLE_PERMISSIONS,
    priority: roleLevel(m.roleKey),
  };
}

export function membershipToInstitution(m: OrganizationMembership): Institution {
  return {
    id: m.organizationId,
    name: m.organizationName ?? 'Organization',
    slug: '',
    type: 'COLLEGE',
  };
}
