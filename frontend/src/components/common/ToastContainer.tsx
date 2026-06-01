'use client';

import { X, CheckCircle, AlertCircle, Info, Rocket } from 'lucide-react';
import { useToastStore } from '@/store/toastStore';
import { cn } from '@/lib/utils';

const VARIANT_STYLES = {
  default: 'border-border bg-card text-foreground',
  success: 'border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-300',
  error: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
  info: 'border-primary/30 bg-brand-soft text-accent-foreground',
} as const;

const VARIANT_ICON = {
  default: Rocket,
  success: CheckCircle,
  error: AlertCircle,
  info: Info,
} as const;

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-2 max-w-sm">
      {toasts.map((t) => {
        const Icon = VARIANT_ICON[t.variant ?? 'default'];
        return (
          <div
            key={t.id}
            role="alert"
            className={cn(
              'pointer-events-auto flex w-full items-start gap-3 rounded-xl border p-4 shadow-lg animate-in slide-in-from-right',
              VARIANT_STYLES[t.variant ?? 'default'],
            )}
          >
            <Icon className="size-5 flex-shrink-0 mt-0.5" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold">{t.title}</p>
              {t.description && <p className="mt-0.5 text-xs opacity-80 leading-relaxed">{t.description}</p>}
              {t.action && (
                <button
                  onClick={() => { t.action!.onClick(); dismiss(t.id); }}
                  className="mt-2 text-xs font-bold underline hover:no-underline"
                >
                  {t.action.label}
                </button>
              )}
            </div>
            <button onClick={() => dismiss(t.id)} className="flex-shrink-0 rounded p-0.5 opacity-50 hover:opacity-100 transition-opacity">
              <X className="size-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
