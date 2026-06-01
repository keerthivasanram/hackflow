'use client';

import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface WizardStep {
  id: string;
  label: string;
  description?: string;
  optional?: boolean;
}

interface Props {
  steps: WizardStep[];
  currentStep: number;
  completedSteps: Set<number>;
  onStepClick: (i: number) => void;
}

export function WizardSteps({ steps, currentStep, completedSteps, onStepClick }: Props) {
  return (
    <nav className="rounded-xl border border-border bg-card p-4 sticky top-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3 px-1">
        Steps · {currentStep + 1} of {steps.length}
      </p>
      <ol className="space-y-1">
        {steps.map((step, i) => {
          const isActive = i === currentStep;
          const isCompleted = completedSteps.has(i);
          const isAccessible = i <= currentStep || isCompleted;
          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => isAccessible && onStepClick(i)}
                disabled={!isAccessible}
                className={cn(
                  'flex w-full items-start gap-3 rounded-lg px-2 py-2 text-left transition-colors',
                  isActive && 'bg-primary/10',
                  !isActive && isAccessible && 'hover:bg-muted',
                  !isAccessible && 'opacity-40 cursor-not-allowed',
                )}
              >
                <span
                  className={cn(
                    'flex size-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-bold',
                    isCompleted
                      ? 'bg-green-100 text-green-700'
                      : isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {isCompleted ? <Check className="size-3" /> : i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={cn('text-xs font-medium', isActive ? 'text-primary' : 'text-foreground')}>
                    {step.label}
                    {step.optional && <span className="ml-1 text-[10px] text-muted-foreground">(opt.)</span>}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
