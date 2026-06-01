'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';

interface FeedbackFormProps {
  existingFeedback?: string;
  onSubmit: (text: string) => Promise<void>;
  disabled?: boolean;
}

export function FeedbackForm({ existingFeedback, onSubmit, disabled }: FeedbackFormProps) {
  const [text, setText] = useState(existingFeedback ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit() {
    if (text.trim().length < 50) {
      setError('Feedback must be at least 50 characters.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await onSubmit(text.trim());
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Written Feedback</h3>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={disabled || saving}
        rows={5}
        placeholder="Share constructive feedback about the project. What worked well? What could be improved? (min. 50 characters)"
        className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none disabled:opacity-50"
      />
      <div className="flex items-center justify-between">
        <span className={`text-xs ${text.length < 50 ? 'text-muted-foreground' : 'text-green-400'}`}>
          {text.length} / 50 min
        </span>
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>
      {!disabled && (
        <button
          onClick={handleSubmit}
          disabled={saving || text.trim().length < 50}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-border py-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50 transition-colors"
        >
          {saving && <Loader2 className="size-4 animate-spin" />}
          {existingFeedback ? 'Update Feedback' : 'Submit Feedback'}
        </button>
      )}
    </div>
  );
}
