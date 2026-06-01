import Image from 'next/image';
import { cn, getInitials } from '@/lib/utils';

interface AvatarWithFallbackProps {
  name: string;
  avatarUrl?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES = {
  xs: 'size-6 text-[10px]',
  sm: 'size-8 text-xs',
  md: 'size-10 text-sm',
  lg: 'size-12 text-base',
  xl: 'size-16 text-xl',
};

const SIZE_PX = { xs: 24, sm: 32, md: 40, lg: 48, xl: 64 };

export function AvatarWithFallback({ name, avatarUrl, size = 'md', className }: AvatarWithFallbackProps) {
  const sizeClass = SIZE_CLASSES[size];
  const px = SIZE_PX[size];

  if (avatarUrl) {
    return (
      <div className={cn('relative rounded-full overflow-hidden flex-shrink-0', sizeClass, className)}>
        <Image src={avatarUrl} alt={name} width={px} height={px} className="object-cover" />
      </div>
    );
  }

  const colors = [
    'bg-indigo-500', 'bg-violet-500', 'bg-blue-500', 'bg-green-500',
    'bg-amber-500', 'bg-pink-500', 'bg-teal-500', 'bg-orange-500',
  ];
  const colorIndex = name.charCodeAt(0) % colors.length;
  const bgColor = colors[colorIndex];

  return (
    <div
      className={cn(
        'flex-shrink-0 rounded-full flex items-center justify-center font-semibold text-white',
        bgColor, sizeClass, className,
      )}
    >
      {getInitials(name)}
    </div>
  );
}
