'use client';

import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { login as loginService, register as registerService, logout as logoutService } from '@/lib/services/auth.service';
import type { LoginFormData, RegisterFormData } from '@/lib/types';

export function useAuth() {
  const router = useRouter();
  const { user, token, isAuthenticated, isLoading, setAuth, logout: clearAuth, setLoading } = useAuthStore();

  async function login(data: LoginFormData) {
    setLoading(true);
    try {
      const { user, token } = await loginService(data);
      setAuth(user, token);
      // Any internal platform-team member lands in the command center; everyone else by legacy role.
      if (user.roleRef?.key === 'SUPER_ADMIN' || user.permissions?.some((p) => p.startsWith('platform:'))) {
        router.push('/platform');
        return;
      }
      
      const ADMIN_PERMISSIONS = [
        'institution:manage_users',
        'institution:assign_roles',
        'institution:view_analytics',
        'event:edit_any',
        'event:view_drafts',
        'submission:lock',
        'judge:assign_others',
        'announcement:broadcast_institution',
        'team:approve_registration',
        'team:bulk_actions'
      ];
      if (user.permissions?.some(p => ADMIN_PERMISSIONS.includes(p))) {
        router.push('/admin');
        return;
      }

      const roleRoutes: Record<string, string> = {
        ADMIN: '/admin',
        ORGANIZER: '/admin',  // organizers need the admin dashboard for event management
        JUDGE: '/judge',
        PARTICIPANT: '/hackathon',  // participants land directly in Browse Events — no dashboard
      };
      router.push(roleRoutes[user.role] ?? '/hackathon');
    } finally {
      setLoading(false);
    }
  }

  async function register(data: RegisterFormData) {
    setLoading(true);
    try {
      const { user, token } = await registerService(data);
      setAuth(user, token);
      // New signups land in Browse Events — the participant entry point.
      router.push('/hackathon');
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try {
      await logoutService();
    } catch {
      // ignore errors on logout
    }
    clearAuth();
    router.push('/');
  }

  return { user, token, isAuthenticated, isLoading, login, register, logout };
}
