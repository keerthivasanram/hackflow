import { cn, timeAgo } from '@/lib/utils';
import { Users, FileCheck, Clock, Star, Trophy, Megaphone, Rocket, UserCheck, Hourglass, UserX, Shield, Flag, UserPlus, Mail, ShieldCheck, UserCog, CalendarCheck, PauseCircle } from 'lucide-react';
import type { Notification, NotificationType } from '@/lib/types';

const TYPE_CONFIG: Record<NotificationType, { icon: React.ElementType; color: string }> = {
  TEAM_INVITE: { icon: Users, color: 'text-blue-500' },
  SUBMISSION_CONFIRMED: { icon: FileCheck, color: 'text-green-500' },
  DEADLINE_REMINDER: { icon: Clock, color: 'text-amber-500' },
  JUDGE_FEEDBACK: { icon: Star, color: 'text-purple-500' },
  WINNER_ANNOUNCED: { icon: Trophy, color: 'text-yellow-500' },
  ANNOUNCEMENT: { icon: Megaphone, color: 'text-indigo-500' },
  HACKATHON_PUBLISHED: { icon: Rocket, color: 'text-violet-500' },
  REGISTRATION_OPENED: { icon: UserPlus, color: 'text-cyan-500' },
  REGISTRATION_APPROVED: { icon: UserCheck, color: 'text-green-500' },
  REGISTRATION_WAITLISTED: { icon: Hourglass, color: 'text-amber-500' },
  REGISTRATION_REJECTED: { icon: UserX, color: 'text-red-500' },
  CHALLENGE_RELEASED: { icon: Shield, color: 'text-red-500' },
  TEAM_JOIN_REQUEST: { icon: UserPlus, color: 'text-blue-500' },
  FLAG_SOLVED: { icon: Flag, color: 'text-emerald-500' },
  INVITE_SENT: { icon: Mail, color: 'text-cyan-500' },
  INVITE_ACCEPTED: { icon: UserCheck, color: 'text-emerald-500' },
  MEMBER_JOINED: { icon: UserPlus, color: 'text-emerald-500' },
  ROLE_ASSIGNED: { icon: ShieldCheck, color: 'text-emerald-500' },
  ROLE_MODIFIED: { icon: UserCog, color: 'text-amber-500' },
  EVENT_ASSIGNED: { icon: CalendarCheck, color: 'text-violet-500' },
  MEMBERSHIP_SUSPENDED: { icon: PauseCircle, color: 'text-red-500' },
};

interface NotificationItemProps {
  notification: Notification;
  onRead?: (id: string) => void;
}

export function NotificationItem({ notification, onRead }: NotificationItemProps) {
  const config = TYPE_CONFIG[notification.type];
  const Icon = config.icon;

  return (
    <button
      className={cn(
        'w-full flex items-start gap-3 px-4 py-3 text-left hover:bg-muted/50 transition-colors',
        !notification.isRead && 'bg-primary/5',
      )}
      onClick={() => onRead?.(notification.id)}
    >
      <div className={cn('mt-0.5 flex size-7 flex-shrink-0 items-center justify-center rounded-full bg-muted', config.color)}>
        <Icon className="size-3.5" />
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn('text-sm leading-snug text-foreground', !notification.isRead && 'font-medium')}>
          {notification.message}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">{timeAgo(notification.createdAt)}</p>
      </div>
      {!notification.isRead && (
        <div className="mt-1.5 size-2 flex-shrink-0 rounded-full bg-primary" />
      )}
    </button>
  );
}
