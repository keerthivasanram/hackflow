'use client';

import { useEffect, useState } from 'react';
import { ThemeProvider } from 'next-themes';
import { ToastContainer } from '@/components/common/ToastContainer';
import { useEventFeed } from '@/hooks/useEventFeed';
import { useAuthStore } from '@/store/authStore';
import { getMe } from '@/lib/services/auth.service';

function EventFeedMount() {
  useEventFeed();
  return null;
}

/** Re-sync the signed-in user (permissions/role/profile) from the backend on focus. */
function AuthSyncMount() {
  const token = useAuthStore((s) => s.token);
  const updateUser = useAuthStore((s) => s.updateUser);
  useEffect(() => {
    if (!token) return;
    const sync = () => { getMe().then(updateUser).catch(() => {}); };
    sync();
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, [token, updateUser]);
  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
      {!mounted ? (
        <div style={{ visibility: 'hidden' }}>{children}</div>
      ) : (
        <>
          <EventFeedMount />
          <AuthSyncMount />
          {children}
          <ToastContainer />
        </>
      )}
    </ThemeProvider>
  );
}
