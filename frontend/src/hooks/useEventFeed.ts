'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/authStore';
import { useNotificationStore } from '@/store/notificationStore';
import { useToastStore } from '@/store/toastStore';
import { getEventType } from '@/lib/event-engine/registry';

interface IncomingEventPublished {
  id: string;
  title: string;
  /** Registry event-type key. */
  type: string;
  bannerUrl?: string;
  organizerName?: string;
}

/** Human label for an event type, sourced from the registry (no hardcoding). */
const typeLabel = (key: string) => getEventType(key).name;

/**
 * Subscribes the current user to real-time event-published push messages.
 * In production this connects to Socket.io via NEXT_PUBLIC_API_URL.
 * In mock mode it simulates an incoming event every ~90 seconds for demo purposes.
 */
export function useEventFeed() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const addNotification = useNotificationStore((s) => s.addNotification);
  const pushToast = useToastStore((s) => s.push);
  const seenIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isAuthenticated) return;

    const handleIncoming = (event: IncomingEventPublished) => {
      if (seenIds.current.has(event.id)) return;
      seenIds.current.add(event.id);

      // 1. In-app toast with action
      pushToast({
        title: `New ${typeLabel(event.type)}: ${event.title}`,
        description: event.organizerName ? `Hosted by ${event.organizerName}` : undefined,
        variant: 'info',
        durationMs: 8000,
        action: {
          label: 'View Event',
          onClick: () => router.push(`/hackathon/${event.id}`),
        },
      });

      // 2. Bell-icon notification
      addNotification({
        id: `notif-event-${event.id}`,
        userId: 'me',
        type: 'HACKATHON_PUBLISHED',
        message: `New ${typeLabel(event.type)} just published: ${event.title}`,
        isRead: false,
        metadata: { hackathonId: event.id, eventType: event.type },
        createdAt: new Date().toISOString(),
      });

      // 3. Browser push (if permission granted)
      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        new Notification(`New ${typeLabel(event.type)} on HackFlow`, {
          body: event.title,
          icon: event.bannerUrl,
        });
      }
    };

    const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';

    if (USE_MOCK) {
      // Demo: simulate a published event after 30s on the first visit per session
      const timer = setTimeout(() => {
        handleIncoming({
          id: 'hack-4',
          title: 'CyberSec CTF — Capture the Flag 2025',
          type: 'CTF',
          organizerName: 'Sarah Chen',
        });
      }, 30_000);
      return () => clearTimeout(timer);
    }

    // Real-time event push is opt-in. To enable: `npm i socket.io-client` and set
    // NEXT_PUBLIC_ENABLE_REALTIME=true. When off (default) we never connect, and the
    // import specifier is hidden from the bundler (indirect importer) so Turbopack
    // never tries to resolve the optional package at build time.
    if (process.env.NEXT_PUBLIC_ENABLE_REALTIME !== 'true') return;

    type SocketIoClient = {
      io: (url: string, opts: { auth: { token: string | null } }) => {
        on: (ev: string, cb: (p: IncomingEventPublished) => void) => void;
        disconnect: () => void;
      };
    };
    let socket: { disconnect: () => void } | null = null;
    (async () => {
      try {
        // eslint-disable-next-line no-new-func
        const dynImport = new Function('m', 'return import(m)') as (m: string) => Promise<SocketIoClient>;
        const { io } = await dynImport('socket.io-client');
        const token = useAuthStore.getState().token;
        const url = process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, '') ?? '';
        if (!url) return;
        const s = io(url, { auth: { token } });
        s.on('event:published', handleIncoming);
        socket = s;
      } catch {
        // socket.io-client not installed; real-time disabled.
      }
    })();

    return () => {
      socket?.disconnect();
    };
  }, [isAuthenticated, addNotification, pushToast, router]);
}
