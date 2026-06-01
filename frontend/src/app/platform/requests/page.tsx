'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/** Organization requests folded into the unified Approvals module. */
export default function OrgRequestsRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/platform/approvals'); }, [router]);
  return null;
}
