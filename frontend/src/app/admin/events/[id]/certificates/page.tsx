'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import {
  Award, ArrowLeft, Save, Sparkles, ShieldCheck, Loader2, AlertTriangle,
  Trophy, Users, ClipboardList, RefreshCcw, ExternalLink,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { CountUp } from '@/components/common/Counters';
import { toast } from '@/store/toastStore';
import { getHackathon } from '@/lib/services/hackathon.service';
import {
  getCertificateTemplate, updateCertificateTemplate, previewEligibleRecipients,
  issueCertificates, listCertificatesForEvent,
  type CertificateTemplate, type EligibleRecipient, type IssuedCertificate,
} from '@/lib/services/certificate.service';
import { cn } from '@/lib/utils';
import type { Hackathon } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

const KIND_LABEL: Record<string, string> = {
  WINNER: 'Winner', PARTICIPATION: 'Participation', JUDGE: 'Judge', ORGANIZER: 'Organizer',
};
const KIND_CLS: Record<string, string> = {
  WINNER:        'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  PARTICIPATION: 'border-primary/30  bg-primary/10  text-primary',
  JUDGE:         'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',
  ORGANIZER:     'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
};

const FIELD = 'w-full rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20';
const LABEL = 'block text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1.5';

const DEFAULT_TEMPLATE: CertificateTemplate = {
  hackathonId: '',
  headline: 'Certificate of Achievement',
  bodyTemplate: 'awarded to {{recipientName}} for outstanding participation in {{eventTitle}}.',
  accentColor: '#6366f1',
};

export default function EventCertificatesPage({ params }: Props) {
  const { id } = use(params);
  const [event, setEvent] = useState<Hackathon | null>(null);
  const [template, setTemplate] = useState<CertificateTemplate>({ ...DEFAULT_TEMPLATE, hackathonId: id });
  const [eligible, setEligible] = useState<EligibleRecipient[]>([]);
  const [issued, setIssued] = useState<IssuedCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [issuing, setIssuing] = useState(false);

  async function refresh() {
    setLoading(true);
    try {
      const [ev, t, eg, is] = await Promise.all([
        getHackathon(id),
        getCertificateTemplate(id).catch(() => null),
        previewEligibleRecipients(id).catch(() => []),
        listCertificatesForEvent(id).catch(() => []),
      ]);
      setEvent(ev);
      if (t) setTemplate({ ...DEFAULT_TEMPLATE, ...t, hackathonId: id });
      setEligible(eg);
      setIssued(is);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, [id]);

  if (loading && !event) return <AppShell><LoadingState variant="page" /></AppShell>;
  if (!event) {
    return <AppShell><EmptyState icon={AlertTriangle} title="Event not found" description="This event no longer exists." /></AppShell>;
  }

  const issuedByUser = new Map(issued.map((c) => [`${c.recipientUserId}::${c.kind}`, c]));
  const pending = eligible.filter((e) => !issuedByUser.has(`${e.userId}::${e.kind}`));
  const ready = !!event.isResultsPublished && (event.effectiveStatus === 'COMPLETED' || event.effectiveStatus === 'ARCHIVED');

  async function handleSaveTemplate() {
    setSaving(true);
    try {
      const saved = await updateCertificateTemplate(id, template);
      setTemplate({ ...DEFAULT_TEMPLATE, ...saved, hackathonId: id });
      toast.success('Template saved');
    } catch (e) {
      toast.error('Failed to save', e instanceof Error ? e.message : undefined);
    } finally { setSaving(false); }
  }

  async function handleIssue() {
    setIssuing(true);
    try {
      const r = await issueCertificates(id, false);
      const cnt = 'issuedCount' in r ? r.issuedCount : 0;
      if (cnt > 0) toast.success(`Issued ${cnt} certificate${cnt === 1 ? '' : 's'}`);
      else toast.info('Nothing new to issue', 'All eligible recipients already have certificates.');
      await refresh();
    } catch (e) {
      toast.error('Issue failed', e instanceof Error ? e.message : undefined);
    } finally { setIssuing(false); }
  }

  return (
    <AppShell>
      {/* ── Hero ─────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 sm:p-8 mb-5">
        <div className="absolute inset-0 mesh-hero opacity-60 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative">
          <Link href="/admin/events" className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="size-3.5" /> Back to events
          </Link>
          <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
                <Award className="size-3" /> Certificates
              </span>
              <h1 className="mt-3 text-display text-3xl sm:text-4xl text-foreground leading-[1.05]">
                {event.title}
              </h1>
              <p className="mt-1.5 text-sm text-muted-foreground">
                Configure the template, preview who&apos;s eligible, and issue in bulk.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3 lg:max-w-md">
              <StatTile icon={Users} label="Eligible" value={eligible.length} />
              <StatTile icon={ClipboardList} label="Pending" value={pending.length} />
              <StatTile icon={ShieldCheck} label="Issued" value={issued.length} />
            </div>
          </div>
        </div>
      </section>

      {!ready && (
        <div className="mb-5 flex items-start gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
          <AlertTriangle className="size-4 mt-0.5 flex-shrink-0" />
          <p>
            <strong>Not ready to issue.</strong> Event must be <code className="font-mono">COMPLETED</code> with <code className="font-mono">isResultsPublished = true</code>.
            Currently: <code className="font-mono">{event.effectiveStatus ?? event.status}</code> · results {event.isResultsPublished ? 'published' : 'unpublished'}.
          </p>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr_400px]">
        {/* ── Template editor ────────────────────────────────────── */}
        <div className="space-y-5">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-display text-lg text-foreground">Template</h2>
              <button
                onClick={handleSaveTemplate}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg btn-electric px-3 py-1.5 text-xs font-bold tracking-wider uppercase disabled:opacity-60"
              >
                {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
                Save
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={LABEL}>Headline</label>
                <input className={FIELD} value={template.headline} onChange={(e) => setTemplate({ ...template, headline: e.target.value })} />
              </div>

              <div>
                <label className={LABEL}>Default body</label>
                <textarea
                  rows={3}
                  className={cn(FIELD, 'font-mono text-xs')}
                  value={template.bodyTemplate}
                  onChange={(e) => setTemplate({ ...template, bodyTemplate: e.target.value })}
                />
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Vars: <code>{'{{recipientName}}'}</code>, <code>{'{{eventTitle}}'}</code>, <code>{'{{teamName}}'}</code>, <code>{'{{projectTitle}}'}</code>, <code>{'{{rank}}'}</code> (winners only)
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={LABEL}>Signatory name</label>
                  <input className={FIELD} value={template.signatoryName ?? ''} onChange={(e) => setTemplate({ ...template, signatoryName: e.target.value })} placeholder="e.g. Dr. Nita Rao" />
                </div>
                <div>
                  <label className={LABEL}>Signatory title</label>
                  <input className={FIELD} value={template.signatoryTitle ?? ''} onChange={(e) => setTemplate({ ...template, signatoryTitle: e.target.value })} placeholder="e.g. HOD, Computer Science" />
                </div>
              </div>

              <div>
                <label className={LABEL}>Accent color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={template.accentColor}
                    onChange={(e) => setTemplate({ ...template, accentColor: e.target.value })}
                    className="h-9 w-12 rounded-md border border-border bg-input cursor-pointer"
                  />
                  <input
                    className={cn(FIELD, 'font-mono text-xs flex-1')}
                    value={template.accentColor}
                    onChange={(e) => setTemplate({ ...template, accentColor: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Eligible recipients */}
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-5 py-3">
              <h2 className="text-display text-lg text-foreground">Eligible recipients</h2>
              <button
                onClick={refresh}
                className="rounded-md border border-border bg-card p-1.5 hover:bg-muted transition-colors"
                aria-label="Refresh"
              >
                <RefreshCcw className="size-3.5" />
              </button>
            </div>

            {eligible.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">
                No eligible recipients yet. Eligibility is computed from declared winners, finalized submissions, and assigned judges.
              </p>
            ) : (
              <div className="divide-y divide-border max-h-[480px] overflow-y-auto">
                {eligible.map((r, i) => {
                  const issuedFor = issuedByUser.get(`${r.userId}::${r.kind}`);
                  return (
                    <div key={`${r.userId}-${r.kind}-${i}`} className="flex items-center gap-3 px-5 py-3">
                      <div className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
                        {(r.name ?? '?').charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{r.name ?? 'Unknown'}</p>
                        <p className="text-[11px] font-mono text-muted-foreground truncate">{r.email}</p>
                      </div>
                      <span className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase flex-shrink-0', KIND_CLS[r.kind] ?? '')}>
                        {r.kind === 'WINNER' && <Trophy className="size-3" />}
                        {KIND_LABEL[r.kind]}{r.kind === 'WINNER' && r.rank ? ` · #${r.rank}` : ''}
                      </span>
                      {issuedFor ? (
                        <Link href={`/certificate/${issuedFor.verificationCode}`} target="_blank" className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 flex-shrink-0">
                          <ShieldCheck className="size-3" /> issued
                        </Link>
                      ) : (
                        <span className="text-[10px] font-bold tracking-wider uppercase text-amber-600 dark:text-amber-400 flex-shrink-0">pending</span>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* ── Issue panel + preview ────────────────────────────── */}
        <aside className="space-y-5">
          <div className="rounded-xl border border-primary/30 bg-primary/[0.04] p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="size-4 text-primary" />
              <h2 className="text-display text-base text-foreground">Bulk issue</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              Generates certificates for everyone in <strong className="text-foreground">Pending</strong>. Recipients can view + share immediately.
            </p>
            <div className="mb-4 grid grid-cols-2 gap-3 text-center">
              <div className="rounded-lg border border-border bg-card p-3">
                <p className="text-display tabular text-2xl text-foreground"><CountUp to={pending.length} /></p>
                <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground mt-1">to issue</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-3">
                <p className="text-display tabular text-2xl text-foreground"><CountUp to={issued.length} /></p>
                <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground mt-1">already issued</p>
              </div>
            </div>
            <button
              onClick={handleIssue}
              disabled={issuing || !ready || pending.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg btn-electric px-4 py-2.5 text-sm font-bold disabled:opacity-50"
            >
              {issuing ? <Loader2 className="size-4 animate-spin" /> : <Award className="size-4" />}
              {issuing ? 'Issuing…' : `Issue ${pending.length} certificate${pending.length === 1 ? '' : 's'}`}
            </button>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Already-issued recipients are skipped automatically.
            </p>
          </div>

          {issued.length > 0 && (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="border-b border-border px-4 py-3">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Recent issued</p>
              </div>
              <div className="divide-y divide-border max-h-72 overflow-y-auto">
                {issued.slice(0, 8).map((c) => (
                  <Link
                    key={c.id}
                    href={`/certificate/${c.verificationCode}`}
                    target="_blank"
                    className="flex items-center gap-2 px-4 py-2.5 hover:bg-muted/40 transition-colors"
                  >
                    <Award className="size-3.5 text-primary flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-foreground truncate">{c.recipientName}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">{c.verificationCode}</p>
                    </div>
                    <ExternalLink className="size-3 text-muted-foreground flex-shrink-0" />
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </AppShell>
  );
}

function StatTile({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: number }) {
  return (
    <div className="rounded-xl border border-border bg-card/70 backdrop-blur p-3">
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="size-3.5 text-primary" />
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">{label}</p>
      </div>
      <p className="text-display tabular text-2xl text-foreground">
        <CountUp to={value} />
      </p>
    </div>
  );
}
