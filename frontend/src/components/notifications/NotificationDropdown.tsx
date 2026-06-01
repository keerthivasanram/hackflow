'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { Bell, X } from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { NotificationItem } from './NotificationItem';
import { EmptyState } from '@/components/common/EmptyState';
import { cn } from '@/lib/utils';

export function NotificationDropdown() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications();

  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button className="relative flex size-9 items-center justify-center rounded-lg hover:bg-muted transition-colors" aria-label="Notifications">
          <Bell className="size-5 text-muted-foreground" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50" />
        <Dialog.Content className="fixed right-4 top-16 z-50 w-80 rounded-xl border border-border bg-card shadow-xl focus:outline-none">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <Dialog.Title className="text-sm font-semibold text-foreground">
              Notifications {unreadCount > 0 && <span className="ml-1 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary">{unreadCount}</span>}
            </Dialog.Title>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button onClick={markAllRead} className="text-xs text-primary hover:underline">
                  Mark all read
                </button>
              )}
              <Dialog.Close asChild>
                <button className="rounded p-1 hover:bg-muted transition-colors">
                  <X className="size-4 text-muted-foreground" />
                </button>
              </Dialog.Close>
            </div>
          </div>
          <div className="max-h-96 overflow-y-auto divide-y divide-border">
            {notifications.length === 0 ? (
              <EmptyState icon={Bell} title="No notifications" description="You're all caught up!" className="py-8" />
            ) : (
              notifications.map((n) => (
                <NotificationItem key={n.id} notification={n} onRead={markRead} />
              ))
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
