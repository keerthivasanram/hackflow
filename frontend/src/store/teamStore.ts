'use client';

import { create } from 'zustand';
import type { Team, TeamMember, TeamInvite } from '@/lib/types';

export interface TeamState {
  currentTeam: Team | null;
  isLoading: boolean;
  setTeam: (team: Team | null) => void;
  clearTeam: () => void;
  addMember: (member: TeamMember) => void;
  removeMember: (userId: string) => void;
  addInvite: (invite: TeamInvite) => void;
  updateInviteStatus: (inviteId: string, status: TeamInvite['status']) => void;
  removeInvite: (inviteId: string) => void;
  setSubmissionId: (submissionId: string) => void;
  setLoading: (loading: boolean) => void;
}

export const useTeamStore = create<TeamState>()((set) => ({
  currentTeam: null,
  isLoading: false,

  setTeam: (team) => set({ currentTeam: team }),
  clearTeam: () => set({ currentTeam: null }),

  addMember: (member) =>
    set((state) => ({
      currentTeam: state.currentTeam
        ? { ...state.currentTeam, members: [...state.currentTeam.members, member] }
        : null,
    })),

  removeMember: (userId) =>
    set((state) => ({
      currentTeam: state.currentTeam
        ? { ...state.currentTeam, members: state.currentTeam.members.filter((m) => m.userId !== userId) }
        : null,
    })),

  addInvite: (invite) =>
    set((state) => ({
      currentTeam: state.currentTeam
        ? { ...state.currentTeam, invites: [...(state.currentTeam.invites ?? []), invite] }
        : null,
    })),

  updateInviteStatus: (inviteId, status) =>
    set((state) => ({
      currentTeam: state.currentTeam
        ? {
            ...state.currentTeam,
            invites: (state.currentTeam.invites ?? []).map((inv) =>
              inv.id === inviteId ? { ...inv, status } : inv,
            ),
          }
        : null,
    })),

  removeInvite: (inviteId) =>
    set((state) => ({
      currentTeam: state.currentTeam
        ? { ...state.currentTeam, invites: (state.currentTeam.invites ?? []).filter((inv) => inv.id !== inviteId) }
        : null,
    })),

  setSubmissionId: (submissionId) =>
    set((state) => ({
      currentTeam: state.currentTeam ? { ...state.currentTeam, submissionId } : null,
    })),

  setLoading: (isLoading) => set({ isLoading }),
}));
