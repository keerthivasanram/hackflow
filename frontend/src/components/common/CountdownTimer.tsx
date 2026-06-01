'use client';

import { useState, useEffect } from 'react';
import { differenceInSeconds } from 'date-fns';
import { cn } from '@/lib/utils';

interface CountdownTimerProps {
  deadline: string | Date;
  className?: string;
  showLabel?: boolean;
  compact?: boolean;
}

export function CountdownTimer({ deadline, className, showLabel = true, compact = false }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0, ended: false });

  useEffect(() => {
    function calc() {
      const now = new Date();
      const target = new Date(deadline);
      const totalSecs = differenceInSeconds(target, now);

      if (totalSecs <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, ended: true });
        return;
      }

      const days = Math.floor(totalSecs / 86400);
      const hours = Math.floor((totalSecs % 86400) / 3600);
      const minutes = Math.floor((totalSecs % 3600) / 60);
      const seconds = totalSecs % 60;
      setTimeLeft({ days, hours, minutes, seconds, ended: false });
    }

    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, [deadline]);

  if (timeLeft.ended) {
    return (
      <span className={cn('text-red-600 font-semibold text-sm', className)}>
        Deadline passed
      </span>
    );
  }

  if (compact) {
    const { days, hours, minutes } = timeLeft;
    const text = days > 0 ? `${days}d ${hours}h` : hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
    return (
      <span className={cn('font-mono text-sm font-semibold tabular-nums', className)}>
        {text}
      </span>
    );
  }

  const units = [
    { label: 'Days', value: timeLeft.days },
    { label: 'Hrs', value: timeLeft.hours },
    { label: 'Min', value: timeLeft.minutes },
    { label: 'Sec', value: timeLeft.seconds },
  ];

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {units.map(({ label, value }) => (
        <div key={label} className="flex flex-col items-center">
          <span className="font-mono text-lg font-bold tabular-nums leading-none">
            {String(value).padStart(2, '0')}
          </span>
          {showLabel && <span className="text-[10px] text-muted-foreground uppercase tracking-wide mt-0.5">{label}</span>}
        </div>
      ))}
    </div>
  );
}
