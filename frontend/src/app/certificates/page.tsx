'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, ExternalLink, Calendar, Copy, Check, ShieldCheck, Trophy } from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { listMyCertificates, type IssuedCertificate } from '@/lib/services/certificate.service';
import { cn } from '@/lib/utils';

const KIND_LABEL: Record<string, string> = {
  WINNER: 'Winner',
  PARTICIPATION: 'Participation',
  JUDGE: 'Judge',
  ORGANIZER: 'Organizer',
};
const KIND_CLS: Record<string, string> = {
  WINNER:        'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  PARTICIPATION: 'border-primary/30  bg-primary/10  text-primary',
  JUDGE:         'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300',
  ORGANIZER:     'border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300',
};

export default function MyCertificatesPage() {
  const [certs, setCerts] = useState<IssuedCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    listMyCertificates().then(setCerts).catch(() => setCerts([])).finally(() => setLoading(false));
  }, []);

  if (loading) return <BrowseShell><LoadingState variant="page" /></BrowseShell>;

  async function copyLink(c: IssuedCertificate) {
    const url = `${window.location.origin}/certificate/${c.verificationCode}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  return (
    <BrowseShell>
      <section className="relative mb-8 overflow-hidden rounded-2xl border border-border p-6 sm:p-8">
        <div className="absolute inset-0 mesh-hero opacity-70 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
            <Award className="size-3" /> Your Wall
          </span>
          <h1 className="mt-3 text-display text-3xl sm:text-4xl text-foreground leading-tight">
            My <span className="text-gradient-electric">certificates</span>
          </h1>
          <p className="mt-2 max-w-xl text-sm text-muted-foreground">
            Every event you placed in, participated in, or judged. Share the link — anyone can verify.
          </p>
        </div>
      </section>

      {certs.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates yet"
          description="Join an event and finalize a submission — once results are published, your certificate appears here."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {certs.map((c) => (
            <article
              key={c.id}
              className="rounded-xl border bg-card p-5 tilt-hover flex flex-col"
              style={{ borderColor: `${c.accentColor ?? '#6366f1'}40` }}
            >
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="flex size-10 items-center justify-center rounded-lg" style={{ background: `${c.accentColor ?? '#6366f1'}1a` }}>
                  <Award className="size-5" style={{ color: c.accentColor ?? '#6366f1' }} />
                </div>
                <span className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wider uppercase', KIND_CLS[c.kind] ?? '')}>
                  {c.kind === 'WINNER' && <Trophy className="size-3" />}
                  {KIND_LABEL[c.kind] ?? c.kind}
                  {c.kind === 'WINNER' && c.rank && ` · #${c.rank}`}
                </span>
              </div>

              <h3 className="text-display text-base text-foreground leading-tight line-clamp-2 mb-1">
                {c.hackathonTitle}
              </h3>
              {c.projectTitle && (
                <p className="text-xs text-muted-foreground italic line-clamp-1 mb-3">
                  &quot;{c.projectTitle}&quot;
                </p>
              )}

              <p className="text-[11px] font-mono text-muted-foreground tabular mb-4 inline-flex items-center gap-1.5">
                <Calendar className="size-3" />
                Issued {new Date(c.issuedAt).toLocaleDateString()}
              </p>

              <div className="mt-auto pt-3 border-t border-border space-y-2">
                <Link
                  href={`/certificate/${c.verificationCode}`}
                  target="_blank"
                  className="flex w-full items-center justify-center gap-1.5 rounded-md btn-electric px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase"
                >
                  View & print <ExternalLink className="size-3" />
                </Link>
                <button
                  onClick={() => copyLink(c)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-secondary px-3 py-1.5 text-[11px] font-bold tracking-wider uppercase text-foreground hover:bg-muted transition-colors"
                >
                  {copiedId === c.id ? <><Check className="size-3" /> Copied!</> : <><Copy className="size-3" /> Copy verify link</>}
                </button>
                <p className="text-center text-[10px] font-mono text-muted-foreground tabular inline-flex w-full items-center justify-center gap-1">
                  <ShieldCheck className="size-3 text-emerald-500" /> {c.verificationCode}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </BrowseShell>
  );
}
