'use client';

import { useState, useEffect, useCallback } from 'react';
import { LifeBuoy, Loader2, Send, CheckCircle2, ShieldAlert, CreditCard, Wrench, HelpCircle } from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
import { PageHeader } from '@/components/common/PageHeader';
import { usePermissions } from '@/hooks/usePermissions';
import { useAuth } from '@/hooks/useAuth';
import { fileSupportTicket, getSupportTickets } from '@/lib/services/platform.service';
import { toast } from '@/store/toastStore';
import { cn, timeAgo } from '@/lib/utils';
import type { SupportTicket, TicketCategory, TicketStatus } from '@/lib/types';

const CATEGORIES: { key: TicketCategory; label: string; icon: React.ElementType }[] = [
  { key: 'TECHNICAL', label: 'Technical', icon: Wrench },
  { key: 'ABUSE', label: 'Abuse / Safety', icon: ShieldAlert },
  { key: 'PAYMENT', label: 'Payment', icon: CreditCard },
  { key: 'OTHER', label: 'Other', icon: HelpCircle },
];

const STATUS_CLS: Record<TicketStatus, string> = {
  OPEN: 'bg-red-500/10 text-red-300 border-red-500/30',
  IN_PROGRESS: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  RESOLVED: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  CLOSED: 'bg-muted text-muted-foreground border-border',
};

export default function SupportPage() {
  const { user } = useAuth();
  const { institution } = usePermissions();
  const orgName = institution?.name ?? 'My Organization';

  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TicketCategory>('TECHNICAL');
  const [sending, setSending] = useState(false);
  const [justSent, setJustSent] = useState(false);

  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);

  const loadMine = useCallback(() => {
    getSupportTickets()
      .then((all) => setTickets(all.filter((t) => t.org === orgName)))
      .finally(() => setLoading(false));
  }, [orgName]);

  useEffect(() => { loadMine(); }, [loadMine]);

  async function submit() {
    if (!subject.trim() || !description.trim()) return;
    setSending(true);
    try {
      await fileSupportTicket({
        subject: subject.trim(),
        description: description.trim(),
        category,
        org: orgName,
        openedBy: user?.name ?? 'Org Admin',
      });
      setSubject(''); setDescription(''); setCategory('TECHNICAL');
      setJustSent(true);
      toast.success('Ticket submitted', 'Escalated to the HackFlow support team.');
      setTimeout(() => setJustSent(false), 4000);
      loadMine();
    } finally {
      setSending(false);
    }
  }

  return (
    <BrowseShell>
      <PageHeader
        title="Help & Support"
        description="Raise an issue with the HackFlow team — it escalates to platform support."
      />

      <div className="grid gap-6 lg:grid-cols-2 max-w-5xl">
        {/* Compose */}
        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <LifeBuoy className="size-4 text-primary" />
            <h2 className="text-sm font-bold text-foreground">Contact Support</h2>
          </div>

          <label className="mono-label-sm text-muted-foreground">Category</label>
          <div className="mb-4 mt-1 grid grid-cols-2 gap-2">
            {CATEGORIES.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setCategory(key)}
                className={cn('flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-all',
                  category === key ? 'border-primary/50 bg-primary/10 text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/40')}>
                <Icon className="size-3.5" /> {label}
              </button>
            ))}
          </div>

          <label className="mono-label-sm text-muted-foreground">Subject</label>
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Brief summary of the issue"
            className="mt-1 mb-4 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20" />

          <label className="mono-label-sm text-muted-foreground">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={5} placeholder="Describe what's happening, with steps if relevant…"
            className="mt-1 mb-4 w-full resize-none rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-ring/20" />

          <button onClick={submit} disabled={!subject.trim() || !description.trim() || sending}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-white shadow-card transition-all hover:opacity-90 disabled:opacity-50">
            {sending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />} Submit to HackFlow
          </button>
          {justSent && (
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-primary">
              <CheckCircle2 className="size-3.5" /> Escalated to the HackFlow support team.
            </p>
          )}
        </section>

        {/* This org's tickets */}
        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-bold text-foreground">Your Tickets</h2>
          {loading ? (
            <div className="flex justify-center py-12"><Loader2 className="size-5 animate-spin text-muted-foreground" /></div>
          ) : tickets.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">No tickets filed yet.</p>
          ) : (
            <ul className="space-y-3">
              {tickets.map((t) => (
                <li key={t.id} className="rounded-lg border border-border bg-background/40 p-3">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-foreground truncate">{t.subject}</p>
                    <span className={cn('ml-auto rounded-md border px-2 py-0.5 mono-label-sm', STATUS_CLS[t.status])}>{t.status.replace('_', ' ')}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">{t.description}</p>
                  <div className="mt-1.5 flex items-center gap-2 mono-label-sm text-muted-foreground">
                    <span>{t.category}</span>
                    {t.assignedTo && <span className="text-primary">· {t.assignedTo}</span>}
                    <span>· {timeAgo(t.createdAt)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </BrowseShell>
  );
}
