'use client';

import { useEffect, useState } from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Animated count-up number — eases from 0 → `to` on mount.
 * Renders the live number with tabular figures; formats with locale separators.
 *
 *   <CountUp to={12480} suffix="+" />            → 12,480+
 *   <CountUp to={2400} prefix="$" suffix="K" />  → $2,400K
 */
export function CountUp({
  to,
  durationMs = 1400,
  prefix = '',
  suffix = '',
}: {
  to: number;
  durationMs?: number;
  prefix?: string;
  suffix?: string;
}) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / durationMs);
      // ease-out-cubic
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(to * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, durationMs]);
  return <>{prefix}{n.toLocaleString()}{suffix}</>;
}

/** Semantic up/down delta chip — green for gain, red for loss, dash for zero. */
export function RankDelta({ delta, size = 'sm' }: { delta: number; size?: 'sm' | 'xs' }) {
  if (delta === 0) {
    return <span className={cn('text-muted-foreground tabular', size === 'xs' ? 'text-[10px]' : 'text-xs')}>—</span>;
  }
  const up = delta > 0;
  const arrowSize = size === 'xs' ? 'size-2.5' : 'size-3';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-0.5 font-bold tabular',
        size === 'xs' ? 'text-[10px]' : 'text-xs',
        up ? 'rank-up' : 'rank-down',
      )}
    >
      {up ? <ArrowUp className={arrowSize} /> : <ArrowDown className={arrowSize} />}
      {up ? '+' : ''}{delta}
    </span>
  );
}
