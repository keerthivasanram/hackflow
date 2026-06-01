'use client';

import { useCallback, useMemo } from 'react';
import { useAuthStore } from '@/store/authStore';

/**
 * Read the current user's effective permissions and check them.
 *
 * Usage:
 *   const { can, canAny, canAll, permissions } = usePermissions();
 *   if (can('event:create')) { ... }
 *   if (canAny(['judge:evaluate', 'judge:override_score'])) { ... }
 */
export function usePermissions() {
  const user = useAuthStore((s) => s.user);
  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);

  const can = useCallback(
    (key: string | undefined) => {
      if (!key) return true; // no permission required = always allowed
      return permissions.includes(key);
    },
    [permissions],
  );

  const canAny = useCallback(
    (keys: string[]) => keys.some((k) => permissions.includes(k)),
    [permissions],
  );

  const canAll = useCallback(
    (keys: string[]) => keys.every((k) => permissions.includes(k)),
    [permissions],
  );

  const cannot = useCallback((key: string) => !permissions.includes(key), [permissions]);

  return {
    permissions,
    role: user?.roleRef,
    institution: user?.institution,
    can,
    canAny,
    canAll,
    cannot,
  };
}
