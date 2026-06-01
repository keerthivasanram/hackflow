import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { createMembership, activateMembershipByInvitation } from './membership.service';
import { pushNotification } from './notification.service';
import { logActivity } from './activity.service';
import { permissionsForRoleKey, membershipToRoleRef, membershipToInstitution } from '@/lib/rbac/workspace';
import { ROLE_PERMISSIONS } from '@/lib/rbac/catalog';
import { getMockCustomRoles } from './roles.service';
import type { Invitation, InvitationKind, User } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';
const KEY = 'invites';

// localStorage-backed invite store (keyed by token) — survives reload + the
// separate accept-login within the same browser.
function loadInvites(): Record<string, Invitation> {
  return loadMock<Record<string, Invitation>>(KEY, {});
}
function saveInvites(map: Record<string, Invitation>): void {
  saveMock(KEY, map);
}

function makeToken() {
  return `inv_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

export interface CreateInvitationInput {
  email: string;
  roleId: string;
  roleName?: string;
  roleKey?: string;
  kind: InvitationKind;
  institutionId: string;
  institutionName?: string;
  invitedById?: string;
  invitedByName?: string;
}

export async function createInvitation(input: CreateInvitationInput): Promise<Invitation> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const token = makeToken();
    const invite: Invitation = {
      id: `invite-${Date.now()}`,
      institutionId: input.institutionId,
      institutionName: input.institutionName,
      email: input.email,
      roleId: input.roleId,
      roleName: input.roleName,
      roleKey: input.roleKey,
      kind: input.kind,
      status: 'PENDING',
      token,
      invitedById: input.invitedById,
      invitedByName: input.invitedByName,
      expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
    };
    const map = loadInvites();
    map[token] = invite;
    saveInvites(map);

    // Open an INVITED membership tied to this invitation (placeholder user until accept).
    await createMembership({
      userId: `pending:${input.email}`,
      userEmail: input.email,
      organizationId: input.institutionId,
      organizationName: input.institutionName,
      roleId: input.roleId,
      roleKey: input.roleKey ?? 'PARTICIPANT',
      roleName: input.roleName,
      status: 'INVITED',
      invitedById: input.invitedById,
      invitationId: invite.id,
    });

    logActivity({
      organizationId: input.institutionId,
      actorId: input.invitedById,
      actorName: input.invitedByName ?? 'Org Admin',
      action: `Invited ${input.email} as ${input.roleName ?? input.roleKey ?? 'member'}`,
      targetType: 'INVITATION',
      targetId: invite.id,
      metadata: { email: input.email, role: input.roleName ?? input.roleKey ?? '' },
    });
    return invite;
  }
  return api.post<Invitation>('/invitations', input);
}

export async function getInvitation(token: string): Promise<Invitation | null> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return loadInvites()[token] ?? null;
  }
  return api.get<Invitation | null>(`/invitations/${token}`, { auth: false });
}

export interface AcceptInvitationInput { name: string; username: string; password: string }

export async function acceptInvitation(token: string, input: AcceptInvitationInput): Promise<{ user: User; token: string }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 600));
    const map = loadInvites();
    const invite = map[token];
    if (!invite) throw new Error('Invitation not found or expired');
    invite.status = 'ACCEPTED';
    invite.acceptedAt = new Date().toISOString();
    saveInvites(map);

    const isAdmin = invite.kind === 'ORG_ADMIN';
    const roleKey = invite.roleKey ?? (isAdmin ? 'INSTITUTION_HOD' : 'PARTICIPANT');
    const userId = `user-${Date.now()}`;

    // Flip the INVITED membership tied to this invite → ACTIVE, bound to the new user.
    const activated = await activateMembershipByInvitation(invite.id, { id: userId, name: input.name, email: invite.email });

    // Resolve permissions: for custom roles, read the actual permission set that the HOD
    // configured (persisted in localStorage). Fall back to catalog lookup for system roles.
    const customRoleList = getMockCustomRoles(invite.institutionId);
    const customRole = customRoleList.find((r) => r.id === invite.roleId);
    const resolvedPermissions = customRole?.permissions
      ?? permissionsForRoleKey(roleKey, invite.institutionId);

    const user: User = {
      id: userId,
      name: input.name,
      username: input.username,
      email: invite.email,
      role: isAdmin ? 'ADMIN' : 'PARTICIPANT',
      isVerified: true,
      skills: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      permissions: resolvedPermissions,
      roleRef: activated ? membershipToRoleRef(activated) : {
        id: invite.roleId, key: roleKey, name: invite.roleName ?? (isAdmin ? 'HOD' : 'Member'),
        isSystem: roleKey in ROLE_PERMISSIONS, priority: isAdmin ? 90 : 40,
      },
      institution: activated ? membershipToInstitution(activated) : (invite.institutionId
        ? { id: invite.institutionId, name: invite.institutionName ?? 'Organization', slug: '', type: 'COLLEGE' }
        : undefined),
      memberships: activated ? [activated] : [],
    };

    // Persist the chosen username so availability checks can detect collisions.
    const takenNames = loadMock<string[]>('usernames', []);
    if (!takenNames.includes(input.username.toLowerCase())) {
      saveMock('usernames', [...takenNames, input.username.toLowerCase()]);
    }

    // Notify the inviting HOD + log the operational activity.
    if (invite.invitedById) {
      pushNotification({
        userId: invite.invitedById,
        type: 'MEMBER_JOINED',
        message: `${input.name} accepted your invitation and joined as ${invite.roleName ?? roleKey}.`,
        metadata: { email: invite.email, role: invite.roleName ?? roleKey, userId },
      });
    }
    logActivity({
      organizationId: invite.institutionId,
      actorId: userId,
      actorName: input.name,
      action: `Accepted invitation and joined as ${invite.roleName ?? roleKey}`,
      targetType: 'MEMBERSHIP',
      targetId: activated?.id,
      metadata: { email: invite.email, role: invite.roleName ?? roleKey },
    });

    return { user, token: `mock_jwt_${user.id}` };
  }
  return api.post<{ user: User; token: string }>(`/invitations/${token}/accept`, input, { auth: false });
}

export async function listInvitations(institutionId: string): Promise<Invitation[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return Object.values(loadInvites()).filter((i) => i.institutionId === institutionId);
  }
  return api.get<Invitation[]>(`/invitations?institutionId=${institutionId}`);
}

export async function revokeInvitation(id: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 250));
    const map = loadInvites();
    for (const [token, inv] of Object.entries(map)) if (inv.id === id) delete map[token];
    saveInvites(map);
    return;
  }
  await api.delete(`/invitations/${id}`);
}

const RESERVED_USERNAMES = ['admin', 'root', 'system', 'hackflow', 'test', 'user', 'support', 'staff', 'superadmin'];

/**
 * Check if a username is available. Mock: reads the `hf_usernames` localStorage set
 * populated by `acceptInvitation`. Real: calls `GET /auth/check-username?username=X`.
 */
export async function checkUsernameAvailable(username: string): Promise<boolean> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 600));
    const taken = loadMock<string[]>('usernames', []);
    const lower = username.toLowerCase();
    return !taken.includes(lower) && !RESERVED_USERNAMES.includes(lower);
  }
  const { available } = await api.get<{ available: boolean }>(
    `/auth/check-username?username=${encodeURIComponent(username)}`,
    { auth: false },
  );
  return available;
}
