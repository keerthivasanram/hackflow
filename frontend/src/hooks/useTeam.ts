'use client';

import { useCallback } from 'react';
import { useTeamStore } from '@/store/teamStore';
import * as teamService from '@/lib/services/team.service';

export function useTeam() {
  const currentTeam = useTeamStore((s) => s.currentTeam);
  const isLoading = useTeamStore((s) => s.isLoading);
  const setTeam = useTeamStore((s) => s.setTeam);
  const setLoading = useTeamStore((s) => s.setLoading);
  const addInvite = useTeamStore((s) => s.addInvite);
  const removeInvite = useTeamStore((s) => s.removeInvite);
  const clearTeam = useTeamStore((s) => s.clearTeam);

  const fetchMyTeam = useCallback(async (hackathonId?: string) => {
    setLoading(true);
    try {
      const team = await teamService.getMyTeam(hackathonId);
      setTeam(team);
    } finally {
      setLoading(false);
    }
  }, [setLoading, setTeam]);

  const createTeam = useCallback(async (hackathonId: string, name: string) => {
    setLoading(true);
    try {
      const team = await teamService.createTeam(hackathonId, name);
      setTeam(team);
      return team;
    } finally {
      setLoading(false);
    }
  }, [setLoading, setTeam]);

  const inviteMember = useCallback(async (email: string) => {
    if (!currentTeam) throw new Error('No team');
    const invite = await teamService.inviteMember(currentTeam.id, email);
    addInvite(invite);
    return invite;
  }, [currentTeam, addInvite]);

  const revokeInvite = useCallback(async (inviteId: string) => {
    await teamService.revokeInvite(inviteId);
    removeInvite(inviteId);
  }, [removeInvite]);

  const leaveTeam = useCallback(async () => {
    if (!currentTeam) return;
    await teamService.leaveTeam(currentTeam.id);
    clearTeam();
  }, [currentTeam, clearTeam]);

  return { currentTeam, isLoading, fetchMyTeam, createTeam, inviteMember, revokeInvite, leaveTeam };
}
