import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { SYSTEM_ROLES } from '@/lib/rbac/catalog';
import type { OrganizationMembership, MembershipStatus, RoleScope } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';
const KEY = 'memberships';

function roleMeta(roleKey: string): { name: string; scope: RoleScope } {
  const r = SYSTEM_ROLES.find((x) => x.key === roleKey);
  return { name: r?.name ?? roleKey, scope: (r?.scope as RoleScope) ?? 'ORG' };
}

function membership(
  partial: Pick<OrganizationMembership, 'userId' | 'organizationId' | 'roleKey'> &
    Partial<OrganizationMembership>,
): OrganizationMembership {
  const { name, scope } = roleMeta(partial.roleKey);
  return {
    id: partial.id ?? `mem-${partial.userId}-${partial.organizationId}`,
    userId: partial.userId,
    userName: partial.userName,
    userEmail: partial.userEmail,
    userAvatarUrl: partial.userAvatarUrl,
    organizationId: partial.organizationId,
    organizationName: partial.organizationName,
    roleId: partial.roleId ?? `role-${partial.roleKey.toLowerCase()}`,
    roleKey: partial.roleKey,
    roleName: partial.roleName ?? name,
    status: partial.status ?? 'ACTIVE',
    scope: partial.scope ?? scope,
    invitedById: partial.invitedById,
    invitationId: partial.invitationId,
    createdAt: partial.createdAt ?? new Date().toISOString(),
    activatedAt: partial.activatedAt ?? (partial.status === 'ACTIVE' ? new Date().toISOString() : undefined),
  };
}

/** Seed memberships for the Default College test accounts so People lists render. */
function seed(): OrganizationMembership[] {
  const org = { organizationId: 'inst-default', organizationName: 'Default College' };
  return [
    membership({ ...org, userId: 'org-hod-001', userName: 'Dr. Nita Rao', userEmail: 'hod@hackflow.com', roleKey: 'INSTITUTION_HOD' }),
    membership({ ...org, userId: 'org-coord-001', userName: 'Carlos Coord', userEmail: 'coordinator@hackflow.com', roleKey: 'COORDINATOR' }),
    membership({ ...org, userId: 'org-staff-001', userName: 'Sofia Staff', userEmail: 'staff@hackflow.com', roleKey: 'STAFF' }),
    membership({ ...org, userId: 'usr-staff-2', userName: 'Aria Booker', userEmail: 'aria@hackflow.com', roleKey: 'STAFF' }),
    membership({ ...org, userId: 'usr-judge-1', userName: 'Marcus Williams', userEmail: 'marcus@hackflow.com', roleKey: 'FACULTY_JUDGE' }),
    membership({ ...org, userId: 'usr-coord-2', userName: 'Lena Ortiz', userEmail: 'lena@hackflow.com', roleKey: 'COORDINATOR' }),
  ];
}

function all(): OrganizationMembership[] {
  return loadMock<OrganizationMembership[]>(KEY, seed());
}
function persist(list: OrganizationMembership[]): void {
  saveMock(KEY, list);
}

export async function listMemberships(organizationId: string): Promise<OrganizationMembership[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return all().filter((m) => m.organizationId === organizationId);
  }
  return api.get<OrganizationMembership[]>(`/organizations/${organizationId}/memberships`);
}

export async function getUserMemberships(userId: string): Promise<OrganizationMembership[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 150));
    return all().filter((m) => m.userId === userId);
  }
  return api.get<OrganizationMembership[]>(`/users/${userId}/memberships`);
}

/** Members holding a given role in an org (ACTIVE only) — drives "People in this role". */
export async function getRoleMembers(organizationId: string, roleKey: string): Promise<OrganizationMembership[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return all().filter((m) => m.organizationId === organizationId && m.roleKey === roleKey && m.status === 'ACTIVE');
  }
  return api.get<OrganizationMembership[]>(`/organizations/${organizationId}/roles/${roleKey}/members`);
}

export interface CreateMembershipInput {
  userId: string;
  userName?: string;
  userEmail?: string;
  organizationId: string;
  organizationName?: string;
  roleId?: string;
  roleKey: string;
  roleName?: string;
  status?: MembershipStatus;
  invitedById?: string;
  invitationId?: string;
}

export async function createMembership(input: CreateMembershipInput): Promise<OrganizationMembership> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 250));
    const list = all();
    const m = membership({ ...input, status: input.status ?? 'INVITED' });
    // De-dupe on (userId, orgId): replace any existing membership for this pair.
    const next = [...list.filter((x) => !(x.userId === m.userId && x.organizationId === m.organizationId)), m];
    persist(next);
    return m;
  }
  return api.post<OrganizationMembership>('/memberships', input);
}

export async function setMembershipStatus(id: string, status: MembershipStatus): Promise<OrganizationMembership> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const list = all();
    const m = list.find((x) => x.id === id);
    if (!m) throw new Error('Membership not found');
    m.status = status;
    if (status === 'ACTIVE' && !m.activatedAt) m.activatedAt = new Date().toISOString();
    persist(list);
    return m;
  }
  return api.patch<OrganizationMembership>(`/memberships/${id}/status`, { status });
}

export async function activateMembership(id: string): Promise<OrganizationMembership> {
  return setMembershipStatus(id, 'ACTIVE');
}

/** Activate the membership tied to an invitation (used by the accept flow). */
export async function activateMembershipByInvitation(invitationId: string, user: { id: string; name?: string; email?: string }): Promise<OrganizationMembership | null> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const list = all();
    const m = list.find((x) => x.invitationId === invitationId);
    if (!m) return null;
    m.status = 'ACTIVE';
    m.activatedAt = new Date().toISOString();
    m.userId = user.id;
    if (user.name) m.userName = user.name;
    if (user.email) m.userEmail = user.email;
    persist(list);
    return m;
  }
  return api.post<OrganizationMembership>(`/invitations/${invitationId}/activate-membership`, user);
}
