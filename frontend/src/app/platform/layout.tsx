'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { usePermissions } from '@/hooks/usePermissions';
import { PlatformShell } from '@/components/platform/PlatformShell';

/**
 * Platform area — for the internal HackFlow team (SUPER_ADMIN + scoped platform
 * roles). Distinct from /admin (org admins). Access requires any platform:* grant.
 */
export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { isAuthenticated } = useAuthStore();
  const { permissions } = usePermissions();
  const allowed = isAuthenticated && permissions.some((p) => p.startsWith('platform:'));

  useEffect(() => {
    if (!allowed) router.replace('/dashboard');
  }, [allowed, router]);

  if (!allowed) return null;
  return <PlatformShell>{children}</PlatformShell>;
}
