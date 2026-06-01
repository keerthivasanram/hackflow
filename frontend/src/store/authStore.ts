'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Role } from '@/lib/types';

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setAuth: (user: User, token: string) => void;
  updateUser: (updates: Partial<User>) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  hasRole: (role: Role | Role[]) => boolean;
  isOrganizer: () => boolean;
  isJudge: () => boolean;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,

      setAuth: (user, token) => {
        if (typeof document !== 'undefined') {
          document.cookie = `hackflow-token=${token}; path=/; max-age=${7 * 24 * 3600}`;
        }
        set({ user, token, isAuthenticated: true, isLoading: false });
      },

      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      logout: () => {
        if (typeof document !== 'undefined') {
          document.cookie = 'hackflow-token=; path=/; max-age=0';
        }
        set({ user: null, token: null, isAuthenticated: false });
      },

      setLoading: (isLoading) => set({ isLoading }),

      hasRole: (role) => {
        const { user } = get();
        if (!user) return false;
        return Array.isArray(role) ? role.includes(user.role) : user.role === role;
      },

      isOrganizer: () => get().hasRole(['ORGANIZER', 'ADMIN']),
      isJudge: () => get().hasRole(['JUDGE', 'ADMIN']),
      isAdmin: () => get().hasRole('ADMIN'),
    }),
    {
      name: 'hackflow-auth',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
