'use client';

import { useState, useEffect } from 'react';
import { SlidersHorizontal, Loader2, Flag, Settings2 } from 'lucide-react';
import { getFeatureFlags, toggleFeatureFlag } from '@/lib/services/platform.service';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import type { FeatureFlag } from '@/lib/types';

function Toggle({ on, busy, onClick }: { on: boolean; busy: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} disabled={busy} aria-pressed={on}
      className={cn('relative inline-flex h-6 w-11 flex-shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
        on ? 'bg-emerald-500' : 'bg-muted')}>
      {busy
        ? <Loader2 className="mx-auto size-3.5 animate-spin text-slate-300" />
        : <span className={cn('inline-block size-4 transform rounded-full bg-white transition-transform', on ? 'translate-x-6' : 'translate-x-1')} />}
    </button>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const actor = user?.name ?? 'Platform Owner';
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => {
    getFeatureFlags().then(setFlags).finally(() => setLoading(false));
  }, []);

  async function toggle(key: string) {
    setBusy(key);
    try {
      const updated = await toggleFeatureFlag(key, actor);
      setFlags((fs) => fs.map((f) => (f.key === key ? updated : f)));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// OPERATIONS</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Settings &amp; Feature Flags</h1>
        <p className="mt-1 text-sm text-slate-400">Global platform switches. Every change is written to the audit log.</p>
      </div>

      <section className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Flag className="size-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-foreground">Feature Flags</h2>
        </div>
        {loading ? (
          <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-slate-500" /></div>
        ) : (
          <ul className="divide-y divide-border">
            {flags.map((f) => (
              <li key={f.key} className="flex items-center justify-between gap-4 py-3.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">{f.name}</p>
                    <span className="mono-label-sm text-slate-600">{f.scope}</span>
                    {f.enabled && <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-1.5 mono-label-sm text-emerald-300">ON</span>}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{f.description}</p>
                </div>
                <Toggle on={f.enabled} busy={busy === f.key} onClick={() => toggle(f.key)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <Settings2 className="size-4 text-emerald-400" />
          <h2 className="text-sm font-bold text-foreground">Platform Settings</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Platform Name', value: 'HackFlow' },
            { label: 'Support Email', value: 'support@hackflow.io' },
            { label: 'Default Trust Score', value: '50' },
            { label: 'Max Orgs per Plan', value: 'Unlimited' },
          ].map((s) => (
            <div key={s.label} className="rounded-lg border border-border bg-background/40 p-3">
              <p className="mono-label-sm text-slate-500">{s.label}</p>
              <p className="mt-1 text-sm font-medium text-foreground">{s.value}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <SlidersHorizontal className="size-3.5" /> Inline editing of platform settings ships in a later release.
        </p>
      </section>
    </div>
  );
}
