'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { usePermissions } from '@/hooks/usePermissions';

/**
 * Admin section access is granted to any user with at least one administrative
 * permission. This means HOD, Coordinator, Staff, and SUPER_ADMIN all see /admin
 * — but the sidebar only shows menu items each role has permission for.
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
  'platform:view_telemetry',
  'team:approve_registration',
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { canAny } = usePermissions();
  const allowed = isAuthenticated && canAny(ADMIN_PERMISSIONS);

  useEffect(() => {
    if (!allowed) router.replace('/dashboard');
  }, [allowed, router]);

  if (!allowed) return null;
  return <>{children}</>;
}
