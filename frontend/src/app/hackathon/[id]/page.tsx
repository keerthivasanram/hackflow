'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  Calendar, Users, Trophy, Clock, ArrowLeft, ArrowRight, Megaphone,
  Lock, Link2, Shield,
} from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { LoadingState } from '@/components/common/LoadingState';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { CountUp } from '@/components/common/Counters';
import { getHackathon, getAnnouncements } from '@/lib/services/hackathon.service';
import { formatDate, formatDateTime, timeAgo } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { Can } from '@/components/auth/Can';
import { usePermissions } from '@/hooks/usePermissions';
import { hasModule, getEventType } from '@/lib/event-engine/registry';
import { cn } from '@/lib/utils';
import type { Hackathon, Announcement } from '@/lib/types';
import { RegistrationModal } from '@/components/hackathon/RegistrationModal';

interface Props { params: Promise<{ id: string }> }

const TABS = ['About', 'Rules', 'Prizes', 'Announcements'] as const;
type Tab = (typeof TABS)[number];

export default function HackathonDetailPage({ params }: Props) {
  const { id } = use(params);
  const { user } = useAuthStore();
  const { can, canAny } = usePermissions();
  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>('About');
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const h = await getHackathon(id);
        setHackathon(h);
        const anns = await getAnnouncements(id).catch(() => []);
        setAnnouncements(anns);
      } catch {
        setHackathon(null);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <div className="min-h-screen flex items-center justify-center"><LoadingState variant="spinner" /></div>;

  if (!hackathon) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-6 py-20">
          <div className="max-w-md text-center">
            <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full border border-border bg-muted">
              <Calendar className="size-8 text-muted-foreground" />
            </div>
            <h1 className="text-display text-2xl text-foreground">Event not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">This event doesn&apos;t exist or may have been removed.</p>
            <Link href="/hackathon" className="mt-6 inline-flex items-center gap-2 rounded-lg btn-electric px-4 py-2 text-sm font-bold active:scale-[0.98]">
              <ArrowLeft className="size-4" /> Back to events
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ── Org-access gate ─────────────────────────────────────────────────
  const isPrivate = hackathon.institutionId && hackathon.accessMode !== 'PUBLIC';
  const isOrgMember = user?.institution?.id === hackathon.institutionId;
  if (isPrivate && !isOrgMember) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-6 py-20">
          <div className="max-w-md text-center">
            <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10">
              <Lock className="size-8 text-amber-500" />
            </div>
            <h1 className="text-display text-3xl text-foreground">Private event</h1>
            <p className="mt-3 text-muted-foreground">
              <span className="font-semibold text-foreground">{hackathon.title}</span> is hosted by{' '}
              <span className="font-semibold text-foreground">{hackathon.institutionName ?? 'an organization'}</span>.
              Only their members can compete.
            </p>
            {hackathon.eventInviteToken && (
              <div className="mt-5">
                <p className="mb-3 text-sm text-muted-foreground">Have an invite link? Click below to create your account and join.</p>
                <Link
                  href={`/join/event/${hackathon.eventInviteToken}`}
                  className="inline-flex items-center gap-2 rounded-lg btn-electric px-5 py-2.5 text-sm font-bold active:scale-[0.98]"
                >
                  <Link2 className="size-4" /> Join via invite link
                </Link>
              </div>
            )}
            <Link href="/hackathon" className="mt-6 inline-block text-sm text-muted-foreground hover:text-foreground transition-colors">
              ← Browse public events
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // ── Status helpers (prefer backend-computed effectiveStatus) ────────
  const effective = hackathon.effectiveStatus ?? hackathon.status;
  const isActive = effective === 'ACTIVE';
  const isJudging = effective === 'JUDGING';
  const isCompleted = effective === 'COMPLETED';
  const isPublished = effective === 'PUBLISHED' || effective === 'UPCOMING';
  const isArchived = effective === 'ARCHIVED';
  const eventTypeMeta = getEventType(hackathon.typeKey ?? hackathon.type);
  const isCtf = hasModule(hackathon.typeKey ?? hackathon.type, 'challenge_engine');

  const statusPillCls =
    isActive    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
    : isJudging ? 'border-amber-500/40  bg-amber-500/10  text-amber-700  dark:text-amber-300'
    : isCompleted ? 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-violet-300'
    : isArchived ? 'border-border        bg-muted/50     text-muted-foreground'
    : isPublished ? 'border-primary/40   bg-primary/10   text-primary'
    :              'border-border       bg-muted        text-muted-foreground';

  // Lifecycle countdown: prefer backend-computed target/label (always correct
  // for ACTIVE → close, JUDGING → judging close, UPCOMING → start).
  const countdownTarget = hackathon.countdownTo
    ?? (isActive ? hackathon.submissionDeadline : isPublished ? hackathon.startDate : null);
  const countdownLabel = hackathon.countdownLabel
    ? `${hackathon.countdownLabel.charAt(0).toUpperCase()}${hackathon.countdownLabel.slice(1)} in`
    : isActive ? 'Submissions close in' : 'Starts in';

  // Stats — fall back to 0 when backend doesn't populate counts yet.
  const stats: Array<{ label: string; value?: number; text?: string }> = [
    { label: 'Teams',       value: hackathon.teamCount ?? 0 },
    { label: 'Submissions', value: hackathon.submissionCount ?? 0 },
    { label: 'Registered',  value: hackathon.registeredCount ?? 0 },
    { label: 'Team size',   text: `${hackathon.minTeamSize}–${hackathon.maxTeamSize}` },
  ];

  const canEdit = can('event:edit_any') || (can('event:edit_own') && user?.id === hackathon.organizerId);
  const canManageTeams = canAny(['team:approve_registration', 'team:bulk_actions', 'event:edit_any']);
  const canManageChallenges = isCtf && can('challenge:create');
  const hasAdminActions = canEdit || canManageTeams || canManageChallenges;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">

        {/* Archive banner — surfaced above the hero when the event is in a
            terminal read-only state. Tells participants exactly what they can/can't do. */}
        {isArchived && (
          <div className="border-b border-border bg-muted/40">
            <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-10 flex items-center justify-center gap-2 text-xs sm:text-sm text-muted-foreground">
              <span className="size-1.5 rounded-full bg-muted-foreground" />
              <strong className="text-foreground">This event is archived.</strong>
              <span>Read-only view. Submissions, scoring, and registration are closed.</span>
            </div>
          </div>
        )}

        {/* ── HERO ────────────────────────────────────────────────────── */}
        <section className="relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 mesh-hero opacity-90" />
          <div className="absolute inset-0 grid-bg opacity-30" />
          {hackathon.bannerUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hackathon.bannerUrl} alt="" className="absolute inset-0 w-full h-full object-cover opacity-15 mix-blend-luminosity pointer-events-none" />
          )}

          <div className="relative mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 lg:px-10">
            <Link href="/hackathon" className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:text-foreground transition-colors">
              <ArrowLeft className="size-3.5" /> ALL EVENTS
            </Link>

            <div className="mt-6 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
              <div className="flex-1 min-w-0">
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase', statusPillCls)}>
                    {isActive && <span className="size-1.5 rounded-full bg-emerald-500 pulse-live" />}
                    {effective}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-border bg-card/70 backdrop-blur px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-foreground">
                    {eventTypeMeta.name}
                  </span>
                  {hackathon.theme && (
                    <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">
                      // {hackathon.theme}
                    </span>
                  )}
                </div>

                <h1 className="text-display text-4xl sm:text-5xl md:text-6xl text-foreground leading-[1.04]">
                  {hackathon.title}
                </h1>

                {hackathon.description && (
                  <p className="mt-4 max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed line-clamp-2">
                    {hackathon.description}
                  </p>
                )}
              </div>

              {/* Countdown (active or upcoming) */}
              {countdownTarget && (
                <div className="rounded-xl border border-border bg-card/80 backdrop-blur p-4 lg:min-w-[220px]">
                  <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">{countdownLabel}</p>
                  <div className="mt-2">
                    <CountdownTimer deadline={countdownTarget} />
                  </div>
                </div>
              )}
            </div>

            {/* Stat strip */}
            <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((s, i) => (
                <div
                  key={s.label}
                  className="rounded-xl border border-border bg-card/70 backdrop-blur p-4 count-rise"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <p className="text-display tabular text-3xl text-foreground leading-none">
                    {s.text ?? <CountUp to={s.value ?? 0} />}
                  </p>
                  <p className="mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Primary CTAs */}
            <div className="mt-7 flex flex-wrap gap-3">
              {!user ? (
                <Link href="/register" className="rounded-lg btn-electric px-6 py-3 text-sm font-bold active:scale-[0.98] inline-flex items-center gap-2">
                  Sign up to join <ArrowRight className="size-4" />
                </Link>
              ) : isActive ? (
                <Link href="/team" className="rounded-lg btn-electric px-6 py-3 text-sm font-bold active:scale-[0.98] inline-flex items-center gap-2">
                  Join / view team <ArrowRight className="size-4" />
                </Link>
              ) : isCompleted ? (
                <Link href={`/leaderboard/${hackathon.id}`} className="rounded-lg btn-electric px-6 py-3 text-sm font-bold active:scale-[0.98] inline-flex items-center gap-2">
                  Final results <Trophy className="size-4" />
                </Link>
              ) : (
                <button onClick={() => setIsRegModalOpen(true)} className="rounded-lg btn-electric px-6 py-3 text-sm font-bold active:scale-[0.98] inline-flex items-center gap-2">
                  Register now <ArrowRight className="size-4" />
                </button>
              )}

              {isCtf && (
                <Link href={`/hackathon/${id}/challenges`} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground hover:border-primary/60 hover:bg-muted transition-all">
                  <Shield className="size-4" /> View challenges
                </Link>
              )}

              {(isActive || isJudging || isCompleted) && (
                <Link href={`/leaderboard/${hackathon.id}`} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground hover:border-primary/60 hover:bg-muted transition-all">
                  <Trophy className="size-4" /> Leaderboard
                </Link>
              )}
            </div>
          </div>
        </section>

        {/* ── BODY ────────────────────────────────────────────────────── */}
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-10">
          <div className="grid gap-8 lg:grid-cols-3">

            {/* Tabs (main) */}
            <div className="lg:col-span-2">
              <div className="flex gap-1 border-b border-border mb-6">
                {TABS.filter((t) => t !== 'Prizes' || hackathon.prizes?.length).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={cn(
                      'relative px-4 py-2.5 text-sm font-semibold transition-colors -mb-px',
                      tab === t ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {t}
                    {t === 'Announcements' && announcements.length > 0 && (
                      <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-bold text-primary tabular">{announcements.length}</span>
                    )}
                    {tab === t && (
                      <span className="absolute -bottom-px left-0 right-0 h-0.5 gradient-electric rounded-full" />
                    )}
                  </button>
                ))}
              </div>

              {tab === 'About' && (
                <p className="text-sm sm:text-base text-foreground leading-relaxed whitespace-pre-line">{hackathon.description}</p>
              )}

              {tab === 'Rules' && (
                <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {hackathon.rules ?? 'No rules specified yet.'}
                </div>
              )}

              {tab === 'Prizes' && hackathon.prizes && (
                <div className="space-y-3">
                  {hackathon.prizes.map((prize, i) => {
                    const medalColor = prize.rank === 1 ? 'text-amber-500' : prize.rank === 2 ? 'text-zinc-400' : 'text-amber-700';
                    const cardRing  = prize.rank === 1 ? 'border-amber-500/40 bg-amber-500/[0.04]' : 'border-border bg-card';
                    return (
                      <div
                        key={prize.id}
                        className={cn('flex items-center gap-4 rounded-xl border p-4 tilt-hover count-rise', cardRing)}
                        style={{ animationDelay: `${i * 60}ms` }}
                      >
                        <div className={cn('flex size-12 items-center justify-center rounded-xl bg-muted text-display text-lg tabular', medalColor)}>
                          #{prize.rank}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-foreground">{prize.title}</p>
                          {prize.description && <p className="text-xs text-muted-foreground mt-0.5">{prize.description}</p>}
                        </div>
                        {prize.amount && (
                          <p className="text-display tabular text-xl text-amber-600 dark:text-amber-400">{prize.amount}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'Announcements' && (
                <div className="space-y-3">
                  {announcements.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-8 text-center">No announcements yet.</p>
                  ) : (
                    announcements.map((ann) => (
                      <div key={ann.id} className="rounded-xl border border-border bg-card p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Megaphone className="size-4 text-primary" />
                            <h4 className="text-sm font-bold text-foreground">{ann.title}</h4>
                          </div>
                          <span className="text-xs text-muted-foreground flex-shrink-0 tabular">{timeAgo(ann.createdAt)}</span>
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{ann.body}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Sidebar info rail */}
            <aside className="space-y-4">
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-3">Event details</p>
                <div className="space-y-3 text-sm">
                  <div className="flex items-start gap-3">
                    <Calendar className="size-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Dates</p>
                      <p className="font-medium text-foreground">{formatDate(hackathon.startDate)} – {formatDate(hackathon.endDate)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="size-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Submission deadline</p>
                      <p className="font-medium text-foreground">{formatDateTime(hackathon.submissionDeadline)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="size-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div className="min-w-0">
                      <p className="text-xs text-muted-foreground">Team size</p>
                      <p className="font-medium text-foreground">{hackathon.minTeamSize}–{hackathon.maxTeamSize} members</p>
                    </div>
                  </div>
                  {hackathon.prizePool && (
                    <div className="flex items-start gap-3">
                      <Trophy className="size-4 text-amber-500 mt-0.5 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Prize pool</p>
                        <p className="text-display tabular text-lg text-amber-600 dark:text-amber-400">{hackathon.prizePool}</p>
                      </div>
                    </div>
                  )}
                  {hackathon.organizer && (
                    <div className="flex items-center gap-3 pt-3 border-t border-border">
                      <AvatarWithFallback name={hackathon.organizer.name} avatarUrl={hackathon.organizer.avatarUrl} size="sm" />
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Organized by</p>
                        <p className="text-sm font-medium text-foreground truncate">{hackathon.organizer.name}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Admin / organizer actions — grouped in a separate panel */}
              {hasAdminActions && (
                <div className="rounded-xl border border-border bg-card p-5 space-y-2">
                  <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1">Organizer tools</p>
                  {canEdit && (
                    <Link
                      href={`/hackathon/${id}/edit`}
                      className="block w-full rounded-lg border border-border py-2 text-center text-sm font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      Edit event
                    </Link>
                  )}
                  <Can anyOf={['team:approve_registration', 'team:bulk_actions', 'event:edit_any']}>
                    <Link
                      href={`/hackathon/${id}/manage/teams`}
                      className="block w-full rounded-lg border border-border py-2 text-center text-sm font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      Manage teams
                    </Link>
                  </Can>
                  {canManageChallenges && (
                    <Link
                      href={`/hackathon/${id}/manage/challenges`}
                      className="block w-full rounded-lg border border-border py-2 text-center text-sm font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      Manage challenges
                    </Link>
                  )}
                </div>
              )}
            </aside>
          </div>
        </div>
      </main>
      <Footer />

      <RegistrationModal
        hackathon={hackathon}
        isOpen={isRegModalOpen}
        onClose={() => setIsRegModalOpen(false)}
      />
    </div>
  );
}
