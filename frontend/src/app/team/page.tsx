'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users, Plus, UserPlus, Mail, Trash2, Crown, Loader2, FileText, X,
  ArrowRight,
} from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import { CountUp } from '@/components/common/Counters';
import {
  getMyTeam, createTeam, inviteMember, revokeInvite, leaveTeam, setTeamSubmission,
} from '@/lib/services/team.service';
import { getHackathons } from '@/lib/services/hackathon.service';
import { createSubmission } from '@/lib/services/submission.service';
import { useAuthStore } from '@/store/authStore';
import { useTeamStore } from '@/store/teamStore';
import { toast } from '@/store/toastStore';
import { formatDate } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Hackathon, HackathonStatus } from '@/lib/types';

const INPUT_CLASS = 'w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20';

export default function TeamPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentTeam, setTeam, isLoading, setLoading } = useTeamStore();

  // Invite state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');

  // Create-team state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [selectedHackathonId, setSelectedHackathonId] = useState('');
  const [activeHackathons, setActiveHackathons] = useState<Hackathon[]>([]);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');

  // Submission-create state
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [submitForm, setSubmitForm] = useState({ projectTitle: '', description: '', githubLink: '' });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const team = await getMyTeam();
        setTeam(team);
      } finally {
        setLoading(false);
      }
    }
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (showCreateForm) {
      getHackathons({ status: 'ACTIVE' }).then((res) => setActiveHackathons(res.data));
    }
  }, [showCreateForm]);

  const isLeader = currentTeam?.leaderId === user?.id;

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!teamName || !selectedHackathonId) return;
    setCreateLoading(true);
    setCreateError('');
    try {
      const team = await createTeam(selectedHackathonId, teamName);
      setTeam(team);
      setShowCreateForm(false);
      setTeamName('');
      setSelectedHackathonId('');
      toast.success('Team created', `"${team.name}" is ready — invite your members.`);
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Failed to create team');
    } finally {
      setCreateLoading(false);
    }
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteEmail || !currentTeam) return;
    setInviteLoading(true);
    setInviteError('');
    try {
      const invite = await inviteMember(currentTeam.id, inviteEmail);
      useTeamStore.getState().addInvite(invite);
      toast.success('Invitation sent', `Invited ${inviteEmail} to join the team.`);
      setInviteEmail('');
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Failed to send invite');
    } finally {
      setInviteLoading(false);
    }
  }

  async function handleRevokeInvite(inviteId: string) {
    await revokeInvite(inviteId);
    useTeamStore.getState().removeInvite(inviteId);
    toast.info('Invitation revoked', 'The pending invite was cancelled.');
  }

  async function handleLeaveTeam() {
    if (!currentTeam) return;
    await leaveTeam(currentTeam.id);
    setTeam(null);
    toast.success('Left team', 'You have left the team.');
  }

  async function handleCreateSubmission(e: React.FormEvent) {
    e.preventDefault();
    if (!currentTeam || !submitForm.projectTitle || !submitForm.description) return;
    setSubmitLoading(true);
    setSubmitError('');
    try {
      const sub = await createSubmission(currentTeam.id, {
        projectTitle: submitForm.projectTitle,
        description: submitForm.description,
        githubLink: submitForm.githubLink || undefined,
        techStack: [],
        isDraft: true,
      }, currentTeam.hackathonId);
      await setTeamSubmission(currentTeam.id, sub.id);
      setTeam({ ...currentTeam, submissionId: sub.id });
      router.push(`/submission/${sub.id}`);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to create submission');
    } finally {
      setSubmitLoading(false);
    }
  }

  if (isLoading) return <BrowseShell><LoadingState variant="page" /></BrowseShell>;

  // ── No team: empty-state hero + optional create form ───────────────
  if (!currentTeam) {
    return (
      <BrowseShell wide>
        <section className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 px-4 pt-2 pb-10 sm:px-6 lg:px-8 mb-6">
          <div className="absolute inset-0 mesh-hero opacity-75 pointer-events-none" />
          <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
          <div className="relative mx-auto max-w-3xl text-center">
            <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">// Squad</span>
            <h1 className="mt-4 text-display text-4xl sm:text-5xl text-foreground leading-[1.05]">
              Build your <span className="text-gradient-electric">squad</span>
            </h1>
            <p className="mt-3 max-w-xl mx-auto text-sm text-muted-foreground">
              Hackathons aren&apos;t a solo sport. Create a team and invite your members, or browse events to join one.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button
                onClick={() => setShowCreateForm(true)}
                className="rounded-lg btn-electric px-6 py-3 text-sm font-bold flex items-center gap-2 active:scale-[0.98]"
              >
                <Plus className="size-4" /> Create team
              </button>
              <Link
                href="/hackathon"
                className="rounded-lg border border-border bg-card px-6 py-3 text-sm font-semibold text-foreground hover:border-primary/60 hover:bg-muted transition-all"
              >
                Browse hackathons
              </Link>
            </div>
          </div>
        </section>

        {showCreateForm && (
          <div className="mx-auto max-w-lg rounded-xl border border-border bg-card p-6 shadow-card">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Create a team</p>
              <button onClick={() => setShowCreateForm(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleCreateTeam} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">Hackathon</label>
                <select
                  value={selectedHackathonId}
                  onChange={(e) => setSelectedHackathonId(e.target.value)}
                  className={INPUT_CLASS}
                  required
                >
                  <option value="">— Choose an active event —</option>
                  {activeHackathons.map((h) => (
                    <option key={h.id} value={h.id}>{h.title}</option>
                  ))}
                </select>
                {activeHackathons.length === 0 && (
                  <p className="mt-1 text-xs text-muted-foreground">
                    No active events. <Link href="/hackathon" className="text-primary hover:underline">Browse all</Link>
                  </p>
                )}
              </div>
              <div>
                <label className="block text-xs font-medium text-foreground mb-1.5">Team name</label>
                <input
                  type="text"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Neural Ninjas"
                  className={INPUT_CLASS}
                  required
                />
              </div>
              {createError && <p className="text-xs text-red-600 dark:text-red-400">{createError}</p>}
              <button
                type="submit"
                disabled={createLoading || !teamName || !selectedHackathonId}
                className="flex w-full items-center justify-center gap-2 rounded-lg btn-electric py-3 text-sm font-bold disabled:opacity-50 active:scale-[0.98]"
              >
                {createLoading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                Create team
              </button>
            </form>
          </div>
        )}
      </BrowseShell>
    );
  }

  // ── Has team: workspace ───────────────────────────────────────────
  const submitted = !!currentTeam.submissionId;
  const memberCount = currentTeam.members.length;
  const hackathonStatus = currentTeam.hackathon?.status as HackathonStatus | undefined;
  const eventActive = hackathonStatus === 'ACTIVE';

  return (
    <BrowseShell wide>
      {/* ── Team hero ──────────────────────────────────────────────── */}
      <section className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 px-4 pt-2 pb-8 sm:px-6 lg:px-8 mb-6">
        <div className="absolute inset-0 mesh-hero opacity-80 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

        <div className="relative mx-auto max-w-6xl">
          <div className="flex items-center gap-2 mb-3">
            <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">// Squad</span>
            {isLeader && (
              <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-amber-700 dark:text-amber-300">
                <Crown className="size-3" /> Leader
              </span>
            )}
          </div>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1 min-w-0">
              <h1 className="text-display text-4xl sm:text-5xl md:text-6xl text-foreground leading-[1.05] truncate">
                {currentTeam.name}
              </h1>
              {currentTeam.hackathon && (
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                  <Link href={`/hackathon/${currentTeam.hackathonId}`} className="font-medium text-primary hover:underline">
                    {currentTeam.hackathon.title}
                  </Link>
                  <StatusBadge status={currentTeam.hackathon.status as HackathonStatus} size="sm" />
                </div>
              )}
            </div>

            {/* Countdown when event active */}
            {eventActive && currentTeam.hackathon && (
              <div className="rounded-xl border border-border bg-card/80 backdrop-blur p-4 lg:min-w-[220px]">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Submissions close in</p>
                <div className="mt-2">
                  <CountdownTimer deadline={currentTeam.hackathon.submissionDeadline} />
                </div>
              </div>
            )}
          </div>

          {/* Stat strip */}
          <div className="mt-7 grid grid-cols-3 gap-3 max-w-xl">
            <div className="rounded-xl border border-border bg-card/70 backdrop-blur p-4 count-rise">
              <p className="text-display tabular text-3xl text-foreground leading-none">
                <CountUp to={memberCount} />
              </p>
              <p className="mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Members</p>
            </div>
            <div className="rounded-xl border border-border bg-card/70 backdrop-blur p-4 count-rise" style={{ animationDelay: '60ms' }}>
              <p className="text-display tabular text-3xl text-foreground leading-none">
                <CountUp to={currentTeam.invites?.filter((i) => i.status === 'PENDING').length ?? 0} />
              </p>
              <p className="mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Pending</p>
            </div>
            <div
              className={cn(
                'rounded-xl p-4 count-rise',
                submitted
                  ? 'gradient-electric'
                  : 'border border-amber-500/40 bg-amber-500/10',
              )}
              style={{ animationDelay: '120ms' }}
            >
              <p className={cn('text-display tabular text-base leading-none', submitted ? 'text-white' : 'text-amber-700 dark:text-amber-300')}>
                {submitted ? 'Submitted' : 'Draft'}
              </p>
              <p className={cn('mt-1.5 text-[10px] font-bold tracking-[0.18em] uppercase', submitted ? 'text-white/80' : 'text-muted-foreground')}>
                Submission
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px] max-w-6xl mx-auto">

        {/* ── Main column ────────────────────────────────────────── */}
        <div className="space-y-5">

          {/* Submission card */}
          {submitted ? (
            <Link
              href={`/submission/${currentTeam.submissionId}`}
              className="block rounded-xl border border-primary/40 bg-card p-5 tilt-hover glow-electric"
            >
              <div className="flex items-center gap-4">
                <div className="flex size-11 items-center justify-center rounded-lg gradient-electric text-white shadow-card">
                  <FileText className="size-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Your submission</p>
                  <p className="text-display text-lg text-foreground">View project submission</p>
                </div>
                <ArrowRight className="size-5 text-primary" />
              </div>
            </Link>
          ) : showSubmitForm ? (
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Create submission</p>
                <button onClick={() => setShowSubmitForm(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                  <X className="size-4" />
                </button>
              </div>
              <form onSubmit={handleCreateSubmission} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Project title</label>
                  <input
                    type="text"
                    value={submitForm.projectTitle}
                    onChange={(e) => setSubmitForm((f) => ({ ...f, projectTitle: e.target.value }))}
                    placeholder="MediAssist AI"
                    className={INPUT_CLASS}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
                  <textarea
                    value={submitForm.description}
                    onChange={(e) => setSubmitForm((f) => ({ ...f, description: e.target.value }))}
                    rows={4}
                    placeholder="Describe your project…"
                    className={`${INPUT_CLASS} resize-none`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">GitHub link (optional)</label>
                  <input
                    type="url"
                    value={submitForm.githubLink}
                    onChange={(e) => setSubmitForm((f) => ({ ...f, githubLink: e.target.value }))}
                    placeholder="https://github.com/…"
                    className={INPUT_CLASS}
                  />
                </div>
                {submitError && <p className="text-xs text-red-600 dark:text-red-400">{submitError}</p>}
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSubmitForm(false)}
                    className="rounded-lg btn-secondary px-4 py-2.5 text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitLoading}
                    className="flex items-center gap-2 rounded-lg btn-electric px-5 py-2.5 text-sm font-bold disabled:opacity-50 active:scale-[0.98]"
                  >
                    {submitLoading && <Loader2 className="size-4 animate-spin" />}
                    Create &amp; continue
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-border bg-card p-7 text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-full bg-amber-500/10 text-amber-500">
                <FileText className="size-5" />
              </div>
              <p className="text-display text-lg text-foreground">No submission yet</p>
              <p className="mt-1 text-xs text-muted-foreground mb-4">Start your project submission for this event.</p>
              <button
                onClick={() => setShowSubmitForm(true)}
                className="inline-flex items-center gap-2 rounded-lg btn-electric px-5 py-2.5 text-sm font-bold active:scale-[0.98]"
              >
                <Plus className="size-4" /> Create submission
              </button>
            </div>
          )}

          {/* Members */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Roster · <span className="tabular text-foreground">{memberCount}</span></p>
            </div>
            <div className="space-y-2">
              {currentTeam.members.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-lg border border-border bg-background px-4 py-3">
                  <AvatarWithFallback name={m.user?.name ?? '?'} avatarUrl={m.user?.avatarUrl} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-foreground truncate">{m.user?.name ?? 'Unknown member'}</p>
                      {m.isLeader && (
                        <span className="inline-flex items-center gap-0.5 rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase text-amber-700 dark:text-amber-300">
                          <Crown className="size-2.5" /> Leader
                        </span>
                      )}
                    </div>
                    {m.user?.email && <p className="text-xs text-muted-foreground truncate">{m.user.email}</p>}
                  </div>
                  <p className="hidden sm:block text-[10px] text-muted-foreground tabular">joined {formatDate(m.joinedAt)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Leave (non-leader only) */}
          {!isLeader && (
            <ConfirmDialog
              trigger={
                <button className="inline-flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/[0.04] px-4 py-2.5 text-sm font-bold text-red-600 dark:text-red-300 hover:bg-red-500/10 transition-colors">
                  Leave team
                </button>
              }
              title="Leave this team?"
              description="You will be removed from the team and will need to rejoin or create a new team."
              confirmLabel="Leave team"
              variant="danger"
              onConfirm={handleLeaveTeam}
            />
          )}
        </div>

        {/* ── Side rail: invites ──────────────────────────────────── */}
        {isLeader && (
          <aside className="space-y-3">
            <div className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="flex items-center gap-2 border-b border-border px-4 py-3">
                <UserPlus className="size-4 text-primary" />
                <h3 className="text-[10px] font-bold tracking-[0.18em] uppercase text-foreground">Invite member</h3>
              </div>
              <form onSubmit={handleInvite} className="p-4 space-y-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="teammate@example.com"
                  className={INPUT_CLASS}
                />
                <button
                  type="submit"
                  disabled={inviteLoading || !inviteEmail}
                  className="flex w-full items-center justify-center gap-2 rounded-lg btn-electric py-2.5 text-sm font-bold disabled:opacity-50 active:scale-[0.98]"
                >
                  {inviteLoading ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                  Send invite
                </button>
                {inviteError && <p className="text-xs text-red-600 dark:text-red-400">{inviteError}</p>}
              </form>

              {currentTeam.invites && currentTeam.invites.filter((i) => i.status === 'PENDING').length > 0 && (
                <div className="border-t border-border px-4 py-3">
                  <p className="mb-2 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">Pending</p>
                  <div className="space-y-1.5">
                    {currentTeam.invites.filter((i) => i.status === 'PENDING').map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-medium text-foreground truncate">{inv.receiver?.name ?? inv.receiver?.email}</p>
                          <p className="text-[10px] text-muted-foreground tabular">expires {formatDate(inv.expiresAt)}</p>
                        </div>
                        <button
                          onClick={() => handleRevokeInvite(inv.id)}
                          className="rounded p-1 text-muted-foreground hover:text-red-600 dark:hover:text-red-400 transition-colors"
                          aria-label="Revoke invite"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-card p-4">
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-1.5">
                <Users className="size-3" /> Roster rules
              </p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Invites expire in 7 days. Members can be removed by the leader. Team size limits apply per event.
              </p>
            </div>
          </aside>
        )}
      </div>
    </BrowseShell>
  );
}
