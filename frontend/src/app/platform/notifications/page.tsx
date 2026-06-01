'use client';

import { useState, useEffect } from 'react';
import { Megaphone, Loader2, Send, Info, AlertTriangle, ShieldAlert, Globe, Building2, CalendarDays } from 'lucide-react';
import { getBroadcasts, sendBroadcast } from '@/lib/services/platform.service';
import { useAuth } from '@/hooks/useAuth';
import { cn, timeAgo } from '@/lib/utils';
import type { Broadcast, BroadcastAudience, BroadcastSeverity } from '@/lib/types';

const SEVERITY: { key: BroadcastSeverity; label: string; icon: React.ElementType; cls: string }[] = [
  { key: 'INFO', label: 'Info', icon: Info, cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300' },
  { key: 'WARNING', label: 'Warning', icon: AlertTriangle, cls: 'border-amber-500/30 bg-amber-500/10 text-amber-300' },
  { key: 'CRITICAL', label: 'Critical', icon: ShieldAlert, cls: 'border-red-500/30 bg-red-500/10 text-red-300' },
];

const AUDIENCE: { key: BroadcastAudience; label: string; icon: React.ElementType }[] = [
  { key: 'ALL', label: 'All users', icon: Globe },
  { key: 'ORGANIZATION', label: 'Organization', icon: Building2 },
  { key: 'EVENT', label: 'Event', icon: CalendarDays },
];

const SEV_DOT: Record<BroadcastSeverity, string> = { INFO: 'bg-emerald-400', WARNING: 'bg-amber-400', CRITICAL: 'bg-red-400' };

export default function NotificationsPage() {
  const { user } = useAuth();
  const actor = user?.name ?? 'Platform Owner';
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<BroadcastAudience>('ALL');
  const [severity, setSeverity] = useState<BroadcastSeverity>('INFO');

  useEffect(() => {
    getBroadcasts().then(setBroadcasts).finally(() => setLoading(false));
  }, []);

  async function handleSend() {
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    try {
      const b = await sendBroadcast({ title: title.trim(), body: body.trim(), audience, severity }, actor);
      setBroadcasts((bs) => [b, ...bs]);
      setTitle(''); setBody(''); setAudience('ALL'); setSeverity('INFO');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="mono-label-sm text-emerald-400">// OPERATIONS</p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-foreground">Notifications</h1>
        <p className="mt-1 text-sm text-slate-400">Broadcast platform-wide announcements and track what's been sent.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Composer */}
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <Megaphone className="size-4 text-emerald-400" />
            <h2 className="text-sm font-bold text-foreground">Compose Broadcast</h2>
          </div>

          <label className="mono-label-sm text-slate-500">Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Scheduled maintenance"
            className="mt-1 mb-4 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />

          <label className="mono-label-sm text-slate-500">Message</label>
          <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={4} placeholder="What do you want to announce?"
            className="mt-1 mb-4 w-full resize-none rounded-lg border border-border bg-input px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />

          <label className="mono-label-sm text-slate-500">Audience</label>
          <div className="mb-4 mt-1 flex gap-2">
            {AUDIENCE.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setAudience(key)}
                className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all',
                  audience === key ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-300' : 'border-border bg-card text-slate-400 hover:border-slate-700')}>
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>

          <label className="mono-label-sm text-slate-500">Severity</label>
          <div className="mb-5 mt-1 flex gap-2">
            {SEVERITY.map(({ key, label, icon: Icon, cls }) => (
              <button key={key} onClick={() => setSeverity(key)}
                className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all',
                  severity === key ? cls : 'border-border bg-card text-slate-400 hover:border-slate-700')}>
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>

          <button onClick={handleSend} disabled={!title.trim() || !body.trim() || sending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 glow-cyan transition-all hover:bg-emerald-400 disabled:opacity-50">
            {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Send Broadcast
          </button>
        </section>

        {/* History */}
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold text-foreground">Sent History</h2>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-slate-500" /></div>
          ) : broadcasts.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">No broadcasts sent yet.</p>
          ) : (
            <ul className="space-y-3">
              {broadcasts.map((b) => (
                <li key={b.id} className="rounded-lg border border-border bg-background/40 p-3">
                  <div className="flex items-center gap-2">
                    <span className={cn('size-2 rounded-full', SEV_DOT[b.severity])} />
                    <p className="text-sm font-semibold text-foreground">{b.title}</p>
                    <span className="mono-label-sm ml-auto text-slate-500">{b.audience}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{b.body}</p>
                  <p className="mt-1.5 mono-label-sm text-slate-600">{timeAgo(b.sentAt)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
