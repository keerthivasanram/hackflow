import { api } from '@/lib/api';
import { mockNotifications } from '@/lib/mock-data';
import { loadMock, saveMock } from './mockStore';
import { useAuthStore } from '@/store/authStore';
import type { Notification, NotificationType } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';
const KEY = 'notif_inbox';

// Event-driven inbox: notifications addressed to a specific userId, persisted so
// an acceptance in one "session" is visible to the inviter (HOD) on next fetch.
function inbox(): Notification[] {
  return loadMock<Notification[]>(KEY, []);
}
function persist(list: Notification[]): void {
  saveMock(KEY, list);
}

export interface PushNotificationInput {
  userId: string;
  type: NotificationType;
  message: string;
  metadata?: Record<string, string>;
}

/** Append a typed, user-addressed notification to the inbox (mock delivery). */
export function pushNotification(input: PushNotificationInput): Notification {
  const n: Notification = {
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    userId: input.userId,
    type: input.type,
    message: input.message,
    metadata: input.metadata,
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  persist([n, ...inbox()]);
  return n;
}

export async function getNotifications(): Promise<Notification[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 250));
    const me = useAuthStore.getState().user?.id;
    const mine = me ? inbox().filter((n) => n.userId === me) : [];
    return [...mine, ...mockNotifications];
  }
  return api.get<Notification[]>('/notifications');
}

export async function markRead(id: string): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 150));
    persist(inbox().map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    return;
  }
  await api.patch(`/notifications/${id}/read`, {});
}

export async function markAllRead(): Promise<void> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const me = useAuthStore.getState().user?.id;
    persist(inbox().map((n) => (n.userId === me ? { ...n, isRead: true } : n)));
    return;
  }
  await api.patch('/notifications/read-all', {});
}
