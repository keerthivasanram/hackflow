import { api } from '@/lib/api';
import { mockUsers } from '@/lib/mock-data';
import { getPermissionsForLegacyRole, LEGACY_ROLE_MAP, SYSTEM_ROLES } from '@/lib/rbac/catalog';
import type { User, LoginFormData, RegisterFormData, Institution, UserRole } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

const MOCK_INSTITUTION: Institution = {
  id: 'inst-default',
  name: 'Default College',
  slug: 'default',
  type: 'COLLEGE',
  logoUrl: undefined,
  domain: '@hackflow.com',
};

/**
 * In mock mode, enrich a User with RBAC fields derived from their legacy `role` enum.
 * In production mode, the backend's /auth/login response already includes these.
 */
function enrichWithRbac(user: User): User {
  if (user.permissions && user.roleRef && user.institution) return user; // backend already complete
  const permissions = user.permissions ?? getPermissionsForLegacyRole(user.role);
  const systemRoleKey = LEGACY_ROLE_MAP[user.role] ?? 'PARTICIPANT';
  const sysRole = SYSTEM_ROLES.find((r) => r.key === systemRoleKey)!;
  const roleRef: UserRole = user.roleRef ?? {
    id: `role-${systemRoleKey.toLowerCase()}`,
    key: systemRoleKey,
    name: sysRole.name,
    description: sysRole.description,
    isSystem: true,
    priority: sysRole.priority,
  };
  // Platform-team members (SUPER_ADMIN / any platform:* grant) operate across ALL orgs and
  // intentionally have no single institution — never stamp them with the default org.
  const isPlatform = roleRef.key === 'SUPER_ADMIN' || permissions.some((p) => p.startsWith('platform:'));
  // Preserve the real institution from the backend; default only for non-platform users.
  return { ...user, permissions, roleRef, institution: user.institution ?? (isPlatform ? undefined : MOCK_INSTITUTION) };
}

export interface AuthResponse {
  user: User;
  token: string;
}

export async function login(data: LoginFormData): Promise<AuthResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 600));
    const user = mockUsers.find((u) => u.email === data.email) ?? mockUsers[0];
    return { user: enrichWithRbac(user), token: 'mock_jwt_token_' + user.role.toLowerCase() };
  }
  const res = await api.post<AuthResponse>('/auth/login', { ...data, email: data.email.toLowerCase() }, { auth: false });
  return { ...res, user: enrichWithRbac(res.user) };
}

export async function register(data: RegisterFormData): Promise<AuthResponse> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 800));
    const newUser: User = {
      id: 'user-new-' + Date.now(),
      name: data.name,
      email: data.email,
      role: data.role,
      isVerified: false,
      bio: data.bio,
      skills: data.skills ?? [],
      college: data.college,
      company: data.company,
      avatarUrl: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    return { user: enrichWithRbac(newUser), token: 'mock_jwt_token_participant' };
  }
  const res = await api.post<AuthResponse>('/auth/register', { ...data, email: data.email.toLowerCase() }, { auth: false });
  return { ...res, user: enrichWithRbac(res.user) };
}

export async function logout(): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return;
  }
  await api.post('/auth/logout', {});
}

export async function verifyEmail(token: string): Promise<{ message: string }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return { message: 'Email verified successfully' };
  }
  return api.post<{ message: string }>('/auth/verify-email', { token }, { auth: false });
}

export async function requestPasswordReset(email: string): Promise<{ message: string }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return { message: 'Reset email sent' };
  }
  return api.post<{ message: string }>('/auth/forgot-password', { email }, { auth: false });
}

export async function resetPassword(token: string, password: string): Promise<{ message: string }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return { message: 'Password reset successfully' };
  }
  return api.post<{ message: string }>('/auth/reset-password', { token, password }, { auth: false });
}

export async function getMe(): Promise<User> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return enrichWithRbac(mockUsers[0]);
  }
  // Backend wraps the profile as { user }; older/other shapes return the user directly.
  const res = await api.get<{ user: User } | User>('/auth/me');
  const user = (res && typeof res === 'object' && 'user' in res) ? (res as { user: User }).user : (res as User);
  return enrichWithRbac(user);
}

export async function getUserById(id: string): Promise<User> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return mockUsers.find((u) => u.id === id) ?? mockUsers[0];
  }
  return api.get<User>(`/users/${id}`);
}

export async function updateProfile(data: Partial<Pick<User, 'name' | 'bio' | 'skills' | 'college' | 'company' | 'githubUrl' | 'linkedinUrl'>>): Promise<User> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 500));
    return { ...mockUsers[0], ...data, updatedAt: new Date().toISOString() };
  }
  return api.put<User>('/auth/profile', data);
}

export async function changePassword(currentPassword: string, newPassword: string): Promise<{ message: string }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    return { message: 'Password updated successfully' };
  }
  return api.post<{ message: string }>('/auth/change-password', { currentPassword, newPassword });
}
