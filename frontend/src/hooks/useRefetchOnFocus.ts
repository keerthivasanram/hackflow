'use client';

import { useEffect, useRef } from 'react';

/**
 * Re-runs `refetch` whenever the tab regains focus / becomes visible.
 * Keeps lists in sync with the database after changes made in another tab,
 * by another admin, or while the tab was backgrounded. No polling.
 */
export function useRefetchOnFocus(refetch: () => void, enabled = true) {
  const ref = useRef(refetch);
  ref.current = refetch;

  useEffect(() => {
    if (!enabled) return;
    const onFocus = () => ref.current();
    const onVisible = () => { if (document.visibilityState === 'visible') ref.current(); };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled]);
}
