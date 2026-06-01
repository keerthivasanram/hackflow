'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { HackathonFormData } from '@/lib/types';

export interface HackathonStore {
  draft: Partial<HackathonFormData> | null;
  draftId: string | null;
  saveDraft: (draft: Partial<HackathonFormData>, id?: string) => void;
  clearDraft: () => void;
}

export const useHackathonStore = create<HackathonStore>()(
  persist(
    (set) => ({
      draft: null,
      draftId: null,
      saveDraft: (draft, id) => set({ draft, draftId: id ?? null }),
      clearDraft: () => set({ draft: null, draftId: null }),
    }),
    {
      name: 'hackflow-hackathon-draft',
    },
  ),
);
