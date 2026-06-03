'use client';

import { useEffect, useState, use } from 'react';
import Link from 'next/link';
import { Award, ShieldCheck, ShieldX, Printer, ArrowLeft, Calendar, Trophy, Users } from 'lucide-react';
import { LoadingState } from '@/components/common/LoadingState';
import { verifyCertificate, type VerifiedCertificate } from '@/lib/services/certificate.service';

interface Props { params: Promise<{ code: string }> }

const KIND_LABEL: Record<string, string> = {
  WINNER: 'Winner',
  PARTICIPATION: 'Participation',
  JUDGE: 'Judge',
  ORGANIZER: 'Organizer',
};

const ORDINAL = (n?: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : n ? `${n}th` : '');

export default function PublicCertificatePage({ params }: Props) {
  const { code } = use(params);
  const [cert, setCert] = useState<VerifiedCertificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    verifyCertificate(code)
      .then(setCert)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) return <LoadingState variant="page" />;

  if (notFound || !cert) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full border border-red-500/30 bg-red-500/10">
            <ShieldX className="size-6 text-red-500" />
          </div>
          <h1 className="text-display text-2xl text-foreground">Certificate not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            The verification code <code className="font-mono text-foreground">{code}</code> doesn&apos;t match any issued certificate. It may have been revoked.
          </p>
          <Link href="/" className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-primary hover:underline">
            <ArrowLeft className="size-3.5" /> Back to HackFlow
          </Link>
        </div>
      </div>
    );
  }

  const accent = cert.accentColor || '#6366f1';
  const issued = new Date(cert.issuedAt);

  return (
    <div className="min-h-screen bg-background">
      {/* Top toolbar — hidden in print */}
      <header className="border-b border-border bg-card/60 backdrop-blur print:hidden">
        <div className="mx-auto max-w-5xl flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="size-3.5" /> HackFlow
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="size-3.5" /> Verified
          </span>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-3 py-1.5 text-xs font-bold tracking-wider uppercase hover:bg-muted"
          >
            <Printer className="size-3.5" /> Print
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 print:p-0 print:max-w-none">
        {/* The certificate itself */}
        <article
          className="relative overflow-hidden rounded-2xl border bg-card shadow-2xl print:shadow-none print:rounded-none print:border-0"
          style={{ borderColor: `${accent}40` }}
        >
          {/* Top + bottom accent bars */}
          <div className="absolute inset-x-0 top-0 h-2" style={{ background: `linear-gradient(90deg, ${accent}, transparent)` }} />
          <div className="absolute inset-x-0 bottom-0 h-2" style={{ background: `linear-gradient(270deg, ${accent}, transparent)` }} />

          <div className="px-8 py-12 sm:px-16 sm:py-16 text-center space-y-6">
            <div className="flex items-center justify-center">
              <div className="flex size-14 items-center justify-center rounded-full" style={{ background: `${accent}1a` }}>
                <Award className="size-7" style={{ color: accent }} />
              </div>
            </div>

            <div>
              <p className="text-[11px] font-bold tracking-[0.32em] uppercase" style={{ color: accent }}>
                Certificate of {KIND_LABEL[cert.kind] ?? 'Achievement'}
              </p>
              {cert.kind === 'WINNER' && cert.rank && (
                <p className="mt-2 inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase" style={{ borderColor: `${accent}60`, color: accent, background: `${accent}10` }}>
                  <Trophy className="size-3.5" /> {ORDINAL(cert.rank)} Place
                </p>
              )}
            </div>

            <h1 className="text-display text-4xl sm:text-5xl text-foreground leading-tight">
              {cert.recipientName ?? 'Recipient'}
            </h1>

            <p className="mx-auto max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
              {cert.bodyText}
            </p>

            {(cert.teamName || cert.projectTitle) && (
              <div className="mx-auto inline-flex flex-wrap items-center justify-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-2">
                {cert.teamName && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-foreground">
                    <Users className="size-3.5 text-muted-foreground" /> {cert.teamName}
                  </span>
                )}
                {cert.projectTitle && (
                  <span className="text-xs font-mono text-foreground">"{cert.projectTitle}"</span>
                )}
              </div>
            )}

            <div className="mx-auto h-px w-32" style={{ background: `${accent}40` }} />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-6 text-left">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1">Event</p>
                <p className="text-sm font-bold text-foreground leading-tight">{cert.hackathonTitle ?? '—'}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1">Issued</p>
                <p className="text-sm font-mono text-foreground tabular inline-flex items-center gap-1.5">
                  <Calendar className="size-3.5 text-muted-foreground" />
                  {issued.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1">Signed by</p>
                <p className="text-sm font-bold text-foreground leading-tight">{cert.signatoryName ?? 'HackFlow'}</p>
                {cert.signatoryTitle && <p className="text-xs text-muted-foreground">{cert.signatoryTitle}</p>}
              </div>
            </div>
          </div>

          {/* Verification footer */}
          <div className="border-t border-border bg-muted/30 px-8 py-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] font-mono text-muted-foreground tabular">
              VERIFY · hackflow.com/certificate/<span className="text-foreground">{cert.code}</span>
            </p>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-300">
              <ShieldCheck className="size-3.5" /> Authentic
            </p>
          </div>
        </article>

        <p className="mt-6 text-center text-xs text-muted-foreground print:hidden">
          Verified by HackFlow · Anyone with this URL can confirm authenticity.
        </p>
      </main>
    </div>
  );
}
