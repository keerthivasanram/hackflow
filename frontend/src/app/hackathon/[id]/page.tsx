'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Calendar, Users, Trophy, Clock, GitBranch, ArrowLeft, Megaphone, Lock, Link2 } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingState } from '@/components/common/LoadingState';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { getHackathon, getAnnouncements } from '@/lib/services/hackathon.service';
import { formatDate, formatDateTime, timeAgo } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { Can } from '@/components/auth/Can';
import { usePermissions } from '@/hooks/usePermissions';
import { hasModule, getEventType } from '@/lib/event-engine/registry';
import type { Hackathon, Announcement } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

const TABS = ['About', 'Rules', 'Prizes', 'Announcements'];

export default function HackathonDetailPage({ params }: Props) {
  const { id } = use(params);
  const { user } = useAuthStore();
  const { can } = usePermissions();
  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('About');

  useEffect(() => {
    async function load() {
      try {
        const h = await getHackathon(id);
        setHackathon(h);
        // Announcements are non-critical — never let them break the page.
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
            <h1 className="text-xl font-bold text-foreground">Event not found</h1>
            <p className="mt-2 text-sm text-muted-foreground">This event doesn&apos;t exist or may have been removed.</p>
            <Link href="/hackathon" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all">
              <ArrowLeft className="size-4" /> Back to events
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  // ── Org-access gate ─────────────────────────────────────────────────────
  const isPrivate = hackathon.institutionId && hackathon.accessMode !== 'PUBLIC';
  const isOrgMember = user?.institution?.id === hackathon.institutionId;
  if (isPrivate && !isOrgMember) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <main className="flex flex-1 items-center justify-center px-6 py-20">
          <div className="max-w-md text-center">
            <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full border border-amber-500/30 bg-amber-500/10">
              <Lock className="size-8 text-amber-400" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Private Event</h1>
            <p className="mt-3 text-muted-foreground">
              <span className="font-medium text-foreground">{hackathon.title}</span> is a private event
              hosted by{' '}
              <span className="font-medium text-foreground">{hackathon.institutionName ?? 'an organization'}</span>.
              Only their members can participate.
            </p>
            {hackathon.accessMode === 'INVITE_LINK' && hackathon.eventInviteToken && (
              <div className="mt-5">
                <p className="mb-3 text-sm text-muted-foreground">
                  Have an invite link? Click it to create your account and join.
                </p>
                <Link
                  href={`/join/event/${hackathon.eventInviteToken}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-5 py-2.5 text-sm font-semibold text-primary hover:bg-primary/20 transition-colors"
                >
                  <Link2 className="size-4" /> Join via Invite Link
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

  const isActive = hackathon.status === 'ACTIVE';
  const isJudging = hackathon.status === 'JUDGING';
  const isCompleted = hackathon.status === 'COMPLETED';

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        {/* Banner */}
        <div className="relative h-72 overflow-hidden border-b border-border">
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-950" />
          <div className="absolute inset-0 grid-bg opacity-60" />
          <div className="pointer-events-none absolute -left-32 top-10 size-96 rounded-full bg-indigo-500/15 blur-[120px]" />
          <div className="pointer-events-none absolute -right-32 bottom-0 size-96 rounded-full bg-purple-500/15 blur-[120px]" />
          {hackathon.bannerUrl && (
            <img src={hackathon.bannerUrl} alt={hackathon.title} className="absolute inset-0 w-full h-full object-cover opacity-25 mix-blend-luminosity" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 px-4 pb-8 sm:px-6 lg:px-10">
            <div className="mx-auto max-w-7xl">
              <Link href="/hackathon" className="mb-4 inline-flex items-center gap-1.5 mono-label text-slate-300 hover:text-indigo-300 transition-colors">
                <ArrowLeft className="size-3.5" /> ALL EVENTS
              </Link>
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    {hackathon.theme && <p className="mono-label text-indigo-300">{hackathon.theme}</p>}
                    <span className="rounded-md border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 mono-label-sm text-indigo-200">
                      {getEventType(hackathon.typeKey ?? hackathon.type).name}
                    </span>
                  </div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">{hackathon.title}</h1>
                </div>
                <StatusBadge status={hackathon.status} />
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-3">
            {/* Main content */}
            <div className="lg:col-span-2">
              {/* Tabs */}
              <div className="flex gap-1 border-b border-border mb-6">
                {TABS.filter((t) => t !== 'Prizes' || hackathon.prizes?.length).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px ${tab === t ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                  >
                    {t}
                    {t === 'Announcements' && announcements.length > 0 && (
                      <span className="ml-1.5 rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary">{announcements.length}</span>
                    )}
                  </button>
                ))}
              </div>

              {tab === 'About' && (
                <div className="prose prose-invert max-w-none">
                  <p className="text-muted-foreground leading-relaxed whitespace-pre-line">{hackathon.description}</p>
                </div>
              )}

              {tab === 'Rules' && (
                <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {hackathon.rules ?? 'No rules specified yet.'}
                </div>
              )}

              {tab === 'Prizes' && hackathon.prizes && (
                <div className="space-y-3">
                  {hackathon.prizes.map((prize) => (
                    <div key={prize.id} className="flex items-center gap-4 rounded-xl border border-border bg-card p-4">
                      <div className="flex size-10 items-center justify-center rounded-full bg-amber-50 text-amber-600 font-bold text-sm flex-shrink-0">
                        #{prize.rank}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-foreground">{prize.title}</p>
                        {prize.description && <p className="text-xs text-muted-foreground mt-0.5">{prize.description}</p>}
                      </div>
                      {prize.amount && (
                        <p className="font-bold text-amber-400">{prize.amount}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {tab === 'Announcements' && (
                <div className="space-y-3">
                  {announcements.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No announcements yet.</p>
                  ) : (
                    announcements.map((ann) => (
                      <div key={ann.id} className="rounded-xl border border-border bg-card p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Megaphone className="size-4 text-primary" />
                            <h4 className="text-sm font-semibold text-foreground">{ann.title}</h4>
                          </div>
                          <span className="text-xs text-muted-foreground flex-shrink-0">{timeAgo(ann.createdAt)}</span>
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{ann.body}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Info card */}
              <div className="rounded-xl border border-border bg-card p-5 space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <Calendar className="size-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Dates</p>
                      <p className="text-sm font-medium text-foreground">{formatDate(hackathon.startDate)} – {formatDate(hackathon.endDate)}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Users className="size-4 text-muted-foreground mt-0.5 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-muted-foreground">Team Size</p>
                      <p className="text-sm font-medium text-foreground">{hackathon.minTeamSize} – {hackathon.maxTeamSize} members</p>
                    </div>
                  </div>
                  {hackathon.prizePool && (
                    <div className="flex items-start gap-3">
                      <Trophy className="size-4 text-amber-400 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="text-xs text-muted-foreground">Prize Pool</p>
                        <p className="text-sm font-bold text-amber-400">{hackathon.prizePool}</p>
                      </div>
                    </div>
                  )}
                  {hackathon.organizer && (
                    <div className="flex items-center gap-3 pt-2 border-t border-border">
                      <AvatarWithFallback name={hackathon.organizer.name} avatarUrl={hackathon.organizer.avatarUrl} size="sm" />
                      <div>
                        <p className="text-xs text-muted-foreground">Organized by</p>
                        <p className="text-sm font-medium text-foreground">{hackathon.organizer.name}</p>
                      </div>
                    </div>
                  )}
                </div>

                {isActive && (
                  <div className="border-t border-border pt-4">
                    <p className="text-xs text-muted-foreground mb-2">Submission deadline</p>
                    <CountdownTimer deadline={hackathon.submissionDeadline} />
                  </div>
                )}

                {user ? (
                  <Link
                    href="/team"
                    className="block w-full rounded-lg bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    {isActive ? 'Join / View Team' : isCompleted ? 'View Results' : 'Register'}
                  </Link>
                ) : (
                  <Link
                    href="/register"
                    className="block w-full rounded-lg bg-primary py-2.5 text-center text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
                  >
                    Sign up to Join
                  </Link>
                )}

                {/* Module-driven: shown only if this event's type enables the challenge engine. */}
                {hasModule(hackathon.typeKey ?? hackathon.type, 'challenge_engine') && (
                  <Link
                    href={`/hackathon/${id}/challenges`}
                    className="block w-full rounded-lg bg-gradient-to-r from-red-600 to-orange-600 py-2.5 text-center text-sm font-semibold text-white hover:opacity-90 transition-opacity"
                  >
                    View Challenges
                  </Link>
                )}

                {/* Organizer / Admin actions — driven by permissions, not roles */}
                {(can('event:edit_any') || (can('event:edit_own') && user?.id === hackathon.organizerId)) && (
                  <Link
                    href={`/hackathon/${id}/edit`}
                    className="block w-full rounded-lg border border-border py-2.5 text-center text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    Edit Hackathon
                  </Link>
                )}
                <Can anyOf={['team:approve_registration', 'team:bulk_actions', 'event:edit_any']}>
                  <Link
                    href={`/hackathon/${id}/manage/teams`}
                    className="block w-full rounded-lg border border-border py-2.5 text-center text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    Manage Teams
                  </Link>
                </Can>
                {/* Module-driven: challenge management only for events with the challenge engine. */}
                {hasModule(hackathon.typeKey ?? hackathon.type, 'challenge_engine') && (
                  <Can permission="challenge:create">
                    <Link
                      href={`/hackathon/${id}/manage/challenges`}
                      className="block w-full rounded-lg border border-border py-2.5 text-center text-sm font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      Manage Challenges
                    </Link>
                  </Can>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
