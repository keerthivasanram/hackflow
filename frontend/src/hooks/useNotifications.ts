'use client';

import { useEffect, useCallback } from 'react';
import { useNotificationStore } from '@/store/notificationStore';
import * as notificationService from '@/lib/services/notification.service';
import { useAuthStore } from '@/store/authStore';

export function useNotifications() {
  const notifications = useNotificationStore((s) => s.notifications);
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const isLoading = useNotificationStore((s) => s.isLoading);
  const setNotifications = useNotificationStore((s) => s.setNotifications);
  const setLoading = useNotificationStore((s) => s.setLoading);
  const markAsRead = useNotificationStore((s) => s.markAsRead);
  const markAllAsRead = useNotificationStore((s) => s.markAllAsRead);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const data = await notificationService.getNotifications();
      setNotifications(data);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, setLoading, setNotifications]);

  const markRead = useCallback(async (id: string) => {
    markAsRead(id);
    await notificationService.markRead(id);
  }, [markAsRead]);

  const markAllRead = useCallback(async () => {
    markAllAsRead();
    await notificationService.markAllRead();
  }, [markAllAsRead]);

  useEffect(() => {
    if (!isAuthenticated) return;
    fetchNotifications();
    // Poll so event-driven notifications (e.g. an invite acceptance) surface
    // without a manual reload; also refetch when the tab regains focus.
    const id = setInterval(fetchNotifications, 20000);
    const onFocus = () => fetchNotifications();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [isAuthenticated, fetchNotifications]);

  return { notifications, unreadCount, isLoading, fetchNotifications, markRead, markAllRead };
}
