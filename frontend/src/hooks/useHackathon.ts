'use client';

import { useState, useCallback } from 'react';
import * as hackathonService from '@/lib/services/hackathon.service';
import type { Hackathon, HackathonFormData } from '@/lib/types';

export function useHackathon() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createHackathon = useCallback(async (data: HackathonFormData): Promise<Hackathon | null> => {
    setIsLoading(true);
    setError(null);
    try {
      return await hackathonService.createHackathon(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create hackathon');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateHackathon = useCallback(async (id: string, data: Partial<HackathonFormData>): Promise<Hackathon | null> => {
    setIsLoading(true);
    setError(null);
    try {
      return await hackathonService.updateHackathon(id, data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to update hackathon');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const publishHackathon = useCallback(async (id: string): Promise<Hackathon | null> => {
    setIsLoading(true);
    setError(null);
    try {
      return await hackathonService.publishHackathon(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to publish hackathon');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { isLoading, error, createHackathon, updateHackathon, publishHackathon };
}
