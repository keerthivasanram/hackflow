import { api } from '@/lib/api';
import { mockOrganizations, mockOrganizationRequests } from '@/lib/mock-data';
import { createInvitation } from '@/lib/services/invitation.service';
import type { Organization, OrganizationRequest, OrgRequestStatus, PlatformStats, InstitutionType, InstitutionStatus } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

// In-memory mock stores (reset on reload).
let requests: OrganizationRequest[] = [...mockOrganizationRequests];
let orgs: Organization[] = [...mockOrganizations];

export interface SubmitRequestInput {
  orgName: string;
  orgType: InstitutionType;
  contactName: string;
  contactEmail: string;
  website?: string;
  expectedUsers?: number;
  message?: string;
}

export async function submitOrganizationRequest(input: SubmitRequestInput): Promise<OrganizationRequest> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    const req: OrganizationRequest = {
      id: `req-${Date.now()}`,
      ...input,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    requests = [req, ...requests];
    // Notify platform admins (mock route handler logs the email).
    void fetch('/api/notify/org-request', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orgName: input.orgName, contactEmail: input.contactEmail }),
    }).catch(() => {});
    return req;
  }
  return api.post<OrganizationRequest>('/organization-requests', input, { auth: false });
}

export async function getOrganizationRequests(status?: OrgRequestStatus): Promise<OrganizationRequest[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 350));
    return status ? requests.filter((r) => r.status === status) : requests;
  }
  const q = status ? `?status=${status}` : '';
  return api.get<OrganizationRequest[]>(`/organization-requests${q}`);
}

export interface ApproveResult {
  organization: Organization;
  inviteLink: string;
}

export async function approveOrganizationRequest(requestId: string): Promise<ApproveResult> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 600));
    const req = requests.find((r) => r.id === requestId);
    if (!req) throw new Error('Request not found');
    const slug = req.orgName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const org: Organization = {
      id: `inst-${Date.now()}`,
      name: req.orgName,
      slug,
      type: req.orgType,
      status: 'PENDING_SETUP',
      domain: undefined,
      hodName: req.contactName,
      userCount: 0,
      eventCount: 0,
      createdAt: new Date().toISOString(),
    };
    orgs = [org, ...orgs];
    req.status = 'APPROVED';
    req.reviewedAt = new Date().toISOString();
    req.createdInstitutionId = org.id;
    // Create the ORG_ADMIN invitation (stored client-side so /invite/accept can read it).
    const invite = await createInvitation({
      email: req.contactEmail,
      kind: 'ORG_ADMIN',
      roleId: 'role-institution_hod',
      roleKey: 'INSTITUTION_HOD',
      roleName: 'HOD',
      institutionId: org.id,
      institutionName: org.name,
    });
    const inviteLink = `${typeof window !== 'undefined' ? window.location.origin : ''}/invite/accept?token=${invite.token}`;
    // "Send" the email — passes org admin info so email shows who approved it.
    void fetch('/api/invitations/send', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email:           req.contactEmail,
        inviteLink,
        kind:            'ORG_ADMIN',
        institutionName: org.name,
        roleName:        'HOD',
        roleKey:         'INSTITUTION_HOD',
        invitedByName:   'HackFlow Platform Team',
        invitedByEmail:  'keerthiv691@gmail.com',
        invitedByRole:   'Platform Admin',
      }),
    }).catch(() => {});
    return { organization: org, inviteLink };
  }
  return api.post<ApproveResult>(`/organization-requests/${requestId}/approve`, {});
}

export async function rejectOrganizationRequest(requestId: string, reason: string): Promise<OrganizationRequest> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const req = requests.find((r) => r.id === requestId);
    if (!req) throw new Error('Request not found');
    req.status = 'REJECTED';
    req.rejectionReason = reason;
    req.reviewedAt = new Date().toISOString();
    return req;
  }
  return api.post<OrganizationRequest>(`/organization-requests/${requestId}/reject`, { reason });
}

export async function getOrganizations(): Promise<Organization[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 350));
    return orgs;
  }
  return api.get<Organization[]>('/organizations');
}

export async function setOrganizationStatus(orgId: string, status: InstitutionStatus): Promise<Organization> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const org = orgs.find((o) => o.id === orgId);
    if (!org) throw new Error('Organization not found');
    org.status = status;
    return org;
  }
  return api.patch<Organization>(`/organizations/${orgId}/status`, { status });
}

export async function verifyOrganization(orgId: string, verified: boolean): Promise<Organization> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 350));
    const org = orgs.find((o) => o.id === orgId);
    if (!org) throw new Error('Organization not found');
    org.verified = verified;
    return org;
  }
  return api.patch<Organization>(`/organizations/${orgId}/verify`, { verified });
}

export async function setTrustScore(orgId: string, trustScore: number): Promise<Organization> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const org = orgs.find((o) => o.id === orgId);
    if (!org) throw new Error('Organization not found');
    org.trustScore = Math.max(0, Math.min(100, trustScore));
    return org;
  }
  return api.patch<Organization>(`/organizations/${orgId}/trust`, { trustScore });
}

export async function getPlatformStats(): Promise<PlatformStats> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return {
      totalOrganizations: orgs.length,
      pendingRequests: requests.filter((r) => r.status === 'PENDING').length,
      activeOrganizations: orgs.filter((o) => o.status === 'ACTIVE').length,
      suspendedOrganizations: orgs.filter((o) => o.status === 'SUSPENDED').length,
      totalUsers: orgs.reduce((s, o) => s + (o.userCount ?? 0), 0),
      totalEvents: orgs.reduce((s, o) => s + (o.eventCount ?? 0), 0),
    };
  }
  return api.get<PlatformStats>('/platform/stats');
}

export interface PublicOrgInfo {
  id: string;
  name: string;
  type: string;
  hodName?: string;
  verified: boolean;
}

export async function getPublicOrgs(search?: string): Promise<PublicOrgInfo[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const mockOrgs: PublicOrgInfo[] = orgs.map((o) => ({
      id: o.id,
      name: o.name,
      type: o.type,
      verified: o.verified ?? false,
      hodName: o.hodName,
    }));
    if (search) {
      const q = search.toLowerCase();
      return mockOrgs.filter((o) => o.name.toLowerCase().includes(q));
    }
    return mockOrgs;
  }
  const q = search ? `?search=${encodeURIComponent(search)}` : '';
  return api.get<PublicOrgInfo[]>(`/organizations/public-list${q}`);
}

import { useAuthStore } from '@/store/authStore';

export async function joinOrganization(organizationId: string): Promise<{ membership: any; organization: any }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const u = useAuthStore.getState().user;
    const allOrgs = await getOrganizations();
    const org = allOrgs.find((o) => o.id === organizationId);
    if (!org) throw new Error('Organization not found');

    const updatedUser = u
      ? {
          ...u,
          institution: { id: org.id, name: org.name, slug: org.slug || org.name.toLowerCase().replace(/ /g, '-'), type: org.type },
          institutionId: org.id,
          institutionName: org.name,
        }
      : null;

    if (updatedUser) {
      useAuthStore.getState().updateUser(updatedUser);
    }

    return {
      membership: { id: 'mem-new', userId: u?.id, organizationId: org.id, status: 'ACTIVE' },
      organization: org,
    };
  }
  
  const res = await api.post<{ membership: any; organization: any }>('/organizations/join', { organizationId });
  
  // Update the local auth state so the user's institution changes immediately on screen!
  const u = useAuthStore.getState().user;
  if (u && res.organization) {
    const updatedUser = {
      ...u,
      institution: {
        id: res.organization.id || res.organization._id,
        name: res.organization.name,
        slug: res.organization.slug || '',
        type: res.organization.type || 'COLLEGE'
      },
      institutionId: res.organization.id || res.organization._id,
      institutionName: res.organization.name
    };
    useAuthStore.getState().updateUser(updatedUser);
  }

  return res;
}
