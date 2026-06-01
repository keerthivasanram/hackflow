'use client';

import { usePermissions } from '@/hooks/usePermissions';

interface CanProps {
  /** Render children only if the user has this single permission. */
  permission?: string;
  /** Render children if the user has ANY of these permissions. */
  anyOf?: string[];
  /** Render children only if the user has ALL of these permissions. */
  allOf?: string[];
  /** Optional fallback shown when the user lacks permission. */
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Conditionally render UI based on the current user's permissions.
 *
 * Usage:
 *   <Can permission="event:create">
 *     <CreateEventButton />
 *   </Can>
 *
 *   <Can anyOf={["event:edit_own", "event:edit_any"]}>
 *     <EditButton />
 *   </Can>
 *
 *   <Can permission="event:delete" fallback={<DisabledButton />}>
 *     <DeleteButton />
 *   </Can>
 */
export function Can({ permission, anyOf, allOf, fallback = null, children }: CanProps) {
  const { can, canAny, canAll } = usePermissions();

  let allowed = false;
  if (permission) allowed = can(permission);
  else if (anyOf && anyOf.length > 0) allowed = canAny(anyOf);
  else if (allOf && allOf.length > 0) allowed = canAll(allOf);
  else allowed = true; // no constraints = allowed

  return allowed ? <>{children}</> : <>{fallback}</>;
}
