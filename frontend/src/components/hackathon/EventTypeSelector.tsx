'use client';

import {
  Trophy, Shield, ShieldCheck, ListChecks, Sparkles, Gamepad2, Mic, CalendarDays,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { EVENT_TYPES, type AccentKey } from '@/lib/event-engine/registry';

/** Resolve a registry icon name → lucide component. */
const ICONS: Record<string, LucideIcon> = {
  Trophy, Shield, ShieldCheck, ListChecks, Sparkles, Gamepad2, Mic, CalendarDays,
};

const ACCENT_GRADIENT: Record<AccentKey, string> = {
  emerald: 'from-emerald-500 to-teal-500',
  red: 'from-red-500 to-orange-500',
  blue: 'from-blue-500 to-cyan-500',
  purple: 'from-purple-500 to-fuchsia-500',
  amber: 'from-amber-500 to-yellow-500',
  pink: 'from-pink-500 to-rose-500',
  cyan: 'from-cyan-500 to-sky-500',
};

interface Props {
  value: string;
  onChange: (typeKey: string) => void;
}

/**
 * Renders the data-driven event types from the registry. Adding a new type =
 * adding a registry entry; this component needs no changes.
 */
export function EventTypeSelector({ value, onChange }: Props) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {EVENT_TYPES.map((t) => {
        const Icon = ICONS[t.icon] ?? Trophy;
        const active = value === t.key;
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onChange(t.key)}
            className={cn(
              'group relative flex items-start gap-3 rounded-xl border p-4 text-left transition-all',
              active
                ? 'border-emerald-500/60 bg-emerald-500/5 ring-2 ring-emerald-500/20'
                : 'border-border bg-card hover:border-emerald-500/30',
            )}
          >
            <div className={cn('flex size-10 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white', ACCENT_GRADIENT[t.accent])}>
              <Icon className="size-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">{t.name}</p>
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{t.description}</p>
            </div>
            {active && <div className="absolute right-3 top-3 size-2 rounded-full bg-emerald-400" />}
          </button>
        );
      })}
    </div>
  );
}

// Backwards-compat export: some code imported EVENT_TYPES from here.
export { EVENT_TYPES };
