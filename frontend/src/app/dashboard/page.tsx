'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePermissions } from '@/hooks/usePermissions';

/**
 * /dashboard is now a pure role-router — no destination renders here.
 *   - Platform-team (any platform:* perm)    → /platform (command center)
 *   - Org admins/coordinators/staff          → /admin    (org control)
 *   - Everyone else (participants, default)  → /hackathon (Browse Events)
 *
 * Participants enter the app directly via /hackathon (no dashboard). Older bookmarks
 * to /dashboard still land them in the right place via this redirect.
 */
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
  'team:bulk_actions',
];

export default function DashboardPage() {
  const router = useRouter();
  const { permissions } = usePermissions();

  const isPlatform = permissions.some((p) => p.startsWith('platform:'));
  const isAdmin = permissions.some((p) => ADMIN_PERMISSIONS.includes(p));

  useEffect(() => {
    if (isPlatform) router.replace('/platform');
    else if (isAdmin) router.replace('/admin');
    else router.replace('/hackathon');
  }, [isPlatform, isAdmin, router]);

  return null;
}
