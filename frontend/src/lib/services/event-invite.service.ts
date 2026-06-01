import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { createMembership } from './membership.service';
import { pushNotification } from './notification.service';
import { logActivity } from './activity.service';
import type { EventInviteLink, User } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

// ── localStorage store ─────────────────────────────────────────────────────
// keyed by token so accept-flow can look up by token in a new tab
const KEY = 'event_invites';

function loadEventInvites(): Record<string, EventInviteLink> {
  return loadMock<Record<string, EventInviteLink>>(KEY, {});
}
function saveEventInvites(map: Record<string, EventInviteLink>): void {
  saveMock(KEY, map);
}

function makeToken(): string {
  return `evt_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface CreateEventInviteInput {
  eventId: string;
  eventTitle: string;
  institutionId: string;
  institutionName: string;
  createdById: string;
  createdByName?: string;
  expiresInDays?: number; // default 7
  maxUses?: number;
}

export interface AcceptEventInviteInput {
  name: string;
  username: string;
  password: string;
  email?: string; // optional pre-fill
}

// ── CRUD ───────────────────────────────────────────────────────────────────

/** HOD creates a shareable event invite link. */
export async function createEventInvite(input: CreateEventInviteInput): Promise<EventInviteLink> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const token = makeToken();
    const days = input.expiresInDays ?? 7;
    const link: EventInviteLink = {
      id: `evt-invite-${Date.now()}`,
      eventId: input.eventId,
      eventTitle: input.eventTitle,
      institutionId: input.institutionId,
      institutionName: input.institutionName,
      token,
      createdById: input.createdById,
      createdByName: input.createdByName,
      expiresAt: new Date(Date.now() + days * 24 * 3600 * 1000).toISOString(),
      maxUses: input.maxUses,
      usedCount: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    const map = loadEventInvites();
    // Deactivate previous active links for same event (one active token per event)
    for (const existing of Object.values(map)) {
      if (existing.eventId === input.eventId && existing.isActive) {
        existing.isActive = false;
      }
    }
    map[token] = link;
    saveEventInvites(map);
    logActivity({
      organizationId: input.institutionId,
      actorId: input.createdById,
      actorName: input.createdByName ?? 'Org Admin',
      action: `Generated event invite link for "${input.eventTitle}"`,
      targetType: 'INVITATION',
      targetId: link.id,
      metadata: { eventId: input.eventId, token },
    });
    return link;
  }
  return api.post<EventInviteLink>(`/events/${input.eventId}/invite-links`, input);
}

/** Public — look up an invite link by token (no auth needed). */
export async function getEventInvite(token: string): Promise<EventInviteLink | null> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const link = loadEventInvites()[token] ?? null;
    if (!link || !link.isActive) return null;
    if (new Date(link.expiresAt) < new Date()) return null;
    if (link.maxUses != null && link.usedCount >= link.maxUses) return null;
    return link;
  }
  return api.get<EventInviteLink | null>(`/event-invites/${token}`, { auth: false });
}

/**
 * Accept an event invite — called after account creation (or for existing users).
 * Creates an ACTIVE org membership (PARTICIPANT) if not already a member.
 */
export async function acceptEventInvite(
  token: string,
  input: AcceptEventInviteInput,
): Promise<{ user: User; token: string }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 700));
    const map = loadEventInvites();
    const link = map[token];
    if (!link || !link.isActive) throw new Error('Event invite not found or has been revoked.');
    if (new Date(link.expiresAt) < new Date()) throw new Error('This invite link has expired.');
    if (link.maxUses != null && link.usedCount >= link.maxUses) throw new Error('This invite link has reached its usage limit.');

    const userId = `user-${Date.now()}`;
    const email = input.email ?? `${input.username.toLowerCase()}@hackflow.local`;

    // Create org membership for the new user
    const membership = await createMembership({
      userId,
      userEmail: email,
      organizationId: link.institutionId,
      organizationName: link.institutionName,
      roleId: 'role-participant',
      roleKey: 'PARTICIPANT',
      roleName: 'Participant',
      status: 'ACTIVE',
      invitedById: link.createdById,
    });

    // Increment use count
    link.usedCount += 1;
    saveEventInvites(map);

    // Persist username
    const takenNames = loadMock<string[]>('usernames', []);
    if (!takenNames.includes(input.username.toLowerCase())) {
      saveMock('usernames', [...takenNames, input.username.toLowerCase()]);
    }

    // Notify the HOD
    if (link.createdById) {
      pushNotification({
        userId: link.createdById,
        type: 'MEMBER_JOINED',
        message: `${input.name} joined via the event invite link for "${link.eventTitle}".`,
        metadata: { eventId: link.eventId, userId },
      });
    }

    logActivity({
      organizationId: link.institutionId,
      actorId: userId,
      actorName: input.name,
      action: `Joined via event invite link for "${link.eventTitle}"`,
      targetType: 'MEMBERSHIP',
      targetId: membership?.id,
      metadata: { eventId: link.eventId },
    });

    const { permissionsForRoleKey } = await import('@/lib/rbac/workspace');
    const { membershipToRoleRef, membershipToInstitution } = await import('@/lib/rbac/workspace');

    const user: User = {
      id: userId,
      name: input.name,
      username: input.username,
      email,
      role: 'PARTICIPANT',
      isVerified: true,
      skills: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      permissions: permissionsForRoleKey('PARTICIPANT', link.institutionId),
      roleRef: membership ? membershipToRoleRef(membership) : {
        id: 'role-participant', key: 'PARTICIPANT', name: 'Participant', isSystem: true, priority: 40,
      },
      institution: membership ? membershipToInstitution(membership) : {
        id: link.institutionId, name: link.institutionName, slug: '', type: 'COLLEGE',
      },
      memberships: membership ? [membership] : [],
    };

    return { user, token: `mock_jwt_${user.id}` };
  }
  return api.post<{ user: User; token: string }>(`/event-invites/${token}/accept`, input, { auth: false });
}

/** HOD revokes a link (sets isActive = false). */
export async function revokeEventInvite(id: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 250));
    const map = loadEventInvites();
    for (const link of Object.values(map)) {
      if (link.id === id) { link.isActive = false; break; }
    }
    saveEventInvites(map);
    return;
  }
  await api.patch(`/event-invites/${id}/revoke`, {});
}

/** List all invite links for an event (HOD management view). */
export async function listEventInvites(eventId: string): Promise<EventInviteLink[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return Object.values(loadEventInvites()).filter((l) => l.eventId === eventId);
  }
  return api.get<EventInviteLink[]>(`/events/${eventId}/invite-links`);
}

/** All invite links ever created within an institution (for the admin events page). */
export async function listOrgEventInvites(institutionId: string): Promise<EventInviteLink[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return Object.values(loadEventInvites()).filter((l) => l.institutionId === institutionId);
  }
  return api.get<EventInviteLink[]>(`/institutions/${institutionId}/event-invites`);
}
