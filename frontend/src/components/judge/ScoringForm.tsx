'use client';

import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import type { Score } from '@/lib/types';

interface ScoringFormProps {
  existingScore?: Score | null;
  onSubmit: (scores: ScoreValues) => Promise<void>;
  disabled?: boolean;
}

export interface ScoreValues {
  innovation: number;
  technicalComplexity: number;
  uiUx: number;
  scalability: number;
  presentation: number;
}

const CRITERIA: { key: keyof ScoreValues; label: string }[] = [
  { key: 'innovation', label: 'Innovation' },
  { key: 'technicalComplexity', label: 'Technical Complexity' },
  { key: 'uiUx', label: 'UI/UX' },
  { key: 'scalability', label: 'Scalability' },
  { key: 'presentation', label: 'Presentation' },
];

function ScoreSlider({ label, value, onChange, disabled }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean }) {
  const pct = (value / 10) * 100;
  const color = value >= 8 ? 'text-green-400' : value >= 5 ? 'text-amber-400' : 'text-red-400';
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-sm font-medium text-foreground">{label}</label>
        <span className={`text-sm font-bold tabular-nums ${color}`}>{value}<span className="text-xs text-muted-foreground font-normal">/10</span></span>
      </div>
      <input
        type="range"
        min={0}
        max={10}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        disabled={disabled}
        className="w-full h-2 appearance-none rounded-full bg-muted cursor-pointer disabled:cursor-not-allowed accent-primary"
        style={{ background: `linear-gradient(to right, hsl(var(--primary)) ${pct}%, hsl(var(--muted)) ${pct}%)` }}
      />
      <div className="flex justify-between text-xs text-muted-foreground mt-0.5">
        <span>0</span><span>5</span><span>10</span>
      </div>
    </div>
  );
}

export function ScoringForm({ existingScore, onSubmit, disabled }: ScoringFormProps) {
  const [values, setValues] = useState<ScoreValues>({
    innovation: existingScore?.innovation ?? 5,
    technicalComplexity: existingScore?.technicalComplexity ?? 5,
    uiUx: existingScore?.uiUx ?? 5,
    scalability: existingScore?.scalability ?? 5,
    presentation: existingScore?.presentation ?? 5,
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existingScore) {
      setValues({
        innovation: existingScore.innovation,
        technicalComplexity: existingScore.technicalComplexity,
        uiUx: existingScore.uiUx,
        scalability: existingScore.scalability,
        presentation: existingScore.presentation,
      });
    }
  }, [existingScore]);

  const total = values.innovation + values.technicalComplexity + values.uiUx + values.scalability + values.presentation;
  const totalPct = (total / 50) * 100;
  const totalColor = total >= 40 ? 'text-green-400' : total >= 25 ? 'text-amber-400' : 'text-red-400';

  async function handleSubmit() {
    setSaving(true);
    try {
      await onSubmit(values);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">Score This Project</h3>
        <div className="text-right">
          <span className={`text-2xl font-bold tabular-nums ${totalColor}`}>{total}</span>
          <span className="text-sm text-muted-foreground">/50</span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-2 rounded-full bg-muted overflow-hidden">
        <div
          className="h-full rounded-full bg-primary transition-all duration-200"
          style={{ width: `${totalPct}%` }}
        />
      </div>

      <div className="space-y-4">
        {CRITERIA.map((c) => (
          <ScoreSlider
            key={c.key}
            label={c.label}
            value={values[c.key]}
            onChange={(v) => setValues((prev) => ({ ...prev, [c.key]: v }))}
            disabled={disabled || saving}
          />
        ))}
      </div>

      {!disabled && (
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {existingScore ? 'Update Score' : 'Submit Score'}
        </button>
      )}
    </div>
  );
}
