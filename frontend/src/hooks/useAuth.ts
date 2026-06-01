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
      const roleRoutes: Record<string, string> = {
        ADMIN: '/admin',
        ORGANIZER: '/dashboard',
        JUDGE: '/judge',
        PARTICIPANT: '/dashboard',
      };
      router.push(roleRoutes[user.role] ?? '/dashboard');
    } finally {
      setLoading(false);
    }
  }

  async function register(data: RegisterFormData) {
    setLoading(true);
    try {
      const { user, token } = await registerService(data);
      setAuth(user, token);
      router.push('/dashboard');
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
