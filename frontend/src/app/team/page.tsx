'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Users, Plus, UserPlus, Mail, Trash2, Crown, Loader2, FileText, X } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { EmptyState } from '@/components/common/EmptyState';
import { LoadingState } from '@/components/common/LoadingState';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CountdownTimer } from '@/components/common/CountdownTimer';
import { getMyTeam, createTeam, inviteMember, revokeInvite, leaveTeam, setTeamSubmission } from '@/lib/services/team.service';
import { getHackathons } from '@/lib/services/hackathon.service';
import { createSubmission } from '@/lib/services/submission.service';
import { useAuthStore } from '@/store/authStore';
import { useTeamStore } from '@/store/teamStore';
import { toast } from '@/store/toastStore';
import { formatDate, timeAgo } from '@/lib/utils';
import type { Hackathon, HackathonStatus } from '@/lib/types';

export default function TeamPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { currentTeam, setTeam, isLoading, setLoading } = useTeamStore();

  // Invite state
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState('');

  // Create team state
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [teamName, setTeamName] = useState('');
  const [selectedHackathonId, setSelectedHackathonId] = useState('');
  const [activeHackathons, setActiveHackathons] = useState<Hackathon[]>([]);
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');

  // Submission creation state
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

  const INPUT_CLASS = 'w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20';

  if (isLoading) return <AppShell><LoadingState variant="page" /></AppShell>;

  return (
    <AppShell>
      <PageHeader
        title="My Team"
        description="Manage your team members and collaborate on hackathons."
      />

      {!currentTeam ? (
        <div className="max-w-lg">
          <EmptyState
            icon={Users}
            title="You're not in a team yet"
            description="Create a new team or accept an invitation to join one."
            action={
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCreateForm(true)}
                  className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-opacity"
                >
                  <Plus className="size-4" /> Create Team
                </button>
                <Link href="/hackathon" className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors">
                  Browse Hackathons
                </Link>
              </div>
            }
          />

          {showCreateForm && (
            <div className="mt-6 rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground">Create a Team</h3>
                <button onClick={() => setShowCreateForm(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                  <X className="size-4" />
                </button>
              </div>
              <form onSubmit={handleCreateTeam} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Select Hackathon</label>
                  <select
                    value={selectedHackathonId}
                    onChange={(e) => setSelectedHackathonId(e.target.value)}
                    className={INPUT_CLASS}
                    required
                  >
                    <option value="">— Choose an active hackathon —</option>
                    {activeHackathons.map((h) => (
                      <option key={h.id} value={h.id}>{h.title}</option>
                    ))}
                  </select>
                  {activeHackathons.length === 0 && (
                    <p className="mt-1 text-xs text-muted-foreground">
                      No active hackathons right now. <Link href="/hackathon" className="text-primary hover:underline">Browse all events</Link>
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Team Name</label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Neural Ninjas"
                    className={INPUT_CLASS}
                    required
                  />
                </div>
                {createError && <p className="text-xs text-red-500">{createError}</p>}
                <button
                  type="submit"
                  disabled={createLoading || !teamName || !selectedHackathonId}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-opacity"
                >
                  {createLoading ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  Create Team
                </button>
              </form>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5 max-w-2xl">
          {/* Team header */}
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-foreground">{currentTeam.name}</h2>
                {currentTeam.hackathon && (
                  <div className="flex items-center gap-2 mt-1">
                    <Link href={`/hackathon/${currentTeam.hackathonId}`} className="text-sm text-primary hover:underline">
                      {currentTeam.hackathon.title}
                    </Link>
                    <StatusBadge status={currentTeam.hackathon.status as HackathonStatus} size="sm" />
                  </div>
                )}
              </div>
              {currentTeam.hackathon && currentTeam.hackathon.status === 'ACTIVE' && (
                <div className="text-right">
                  <p className="text-xs text-muted-foreground mb-1">Deadline</p>
                  <CountdownTimer deadline={currentTeam.hackathon.submissionDeadline} compact />
                </div>
              )}
            </div>

            {currentTeam.submissionId && (
              <Link
                href={`/submission/${currentTeam.submissionId}`}
                className="mt-4 flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm hover:border-emerald-500/50 transition-colors"
              >
                <span className="font-medium text-emerald-300">View Project Submission</span>
                <span className="text-emerald-400 text-xs">→</span>
              </Link>
            )}
          </div>

          {/* Submission creation card (when no submission yet) */}
          {!currentTeam.submissionId && (
            showSubmitForm ? (
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-semibold text-foreground">Create Submission</h3>
                  <button onClick={() => setShowSubmitForm(false)} className="text-muted-foreground hover:text-foreground transition-colors">
                    <X className="size-4" />
                  </button>
                </div>
                <form onSubmit={handleCreateSubmission} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-1.5">Project Title</label>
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
                    <label className="block text-sm font-medium text-foreground mb-1.5">GitHub Link (optional)</label>
                    <input
                      type="url"
                      value={submitForm.githubLink}
                      onChange={(e) => setSubmitForm((f) => ({ ...f, githubLink: e.target.value }))}
                      placeholder="https://github.com/…"
                      className={INPUT_CLASS}
                    />
                  </div>
                  {submitError && <p className="text-xs text-red-500">{submitError}</p>}
                  <div className="flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowSubmitForm(false)}
                      className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitLoading}
                      className="flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-opacity"
                    >
                      {submitLoading && <Loader2 className="size-4 animate-spin" />}
                      Create &amp; Continue
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-card p-6 text-center">
                <div className="flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 mx-auto mb-3">
                  <FileText className="size-5" />
                </div>
                <h3 className="text-sm font-semibold text-foreground">No submission yet</h3>
                <p className="text-xs text-muted-foreground mt-1 mb-4">Start your project submission for this hackathon</p>
                <button
                  onClick={() => setShowSubmitForm(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-opacity"
                >
                  <Plus className="size-4" /> Create Submission
                </button>
              </div>
            )
          )}

          {/* Members */}
          <div className="rounded-xl border border-border bg-card p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Members ({currentTeam.members.length})</h3>
            <div className="space-y-2">
              {currentTeam.members.map((m) => (
                <div key={m.id} className="flex items-center gap-3 rounded-lg border border-border px-4 py-3">
                  <AvatarWithFallback name={m.user.name} avatarUrl={m.user.avatarUrl} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-foreground">{m.user.name}</p>
                      {m.isLeader && (
                        <span className="flex items-center gap-0.5 text-xs text-amber-600">
                          <Crown className="size-3" /> Leader
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{m.user.email}</p>
                  </div>
                  <p className="text-xs text-muted-foreground hidden sm:block">Joined {formatDate(m.joinedAt)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Invite form (leader only) */}
          {isLeader && (
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <UserPlus className="size-4" /> Invite Member
              </h3>
              <form onSubmit={handleInvite} className="flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="team@example.com"
                  className="flex-1 rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
                />
                <button
                  type="submit"
                  disabled={inviteLoading || !inviteEmail}
                  className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all"
                >
                  {inviteLoading ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                  Invite
                </button>
              </form>
              {inviteError && <p className="mt-2 text-xs text-red-500">{inviteError}</p>}

              {currentTeam.invites && currentTeam.invites.filter((i) => i.status === 'PENDING').length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-medium text-muted-foreground mb-2">Pending Invitations</p>
                  <div className="space-y-2">
                    {currentTeam.invites.filter((i) => i.status === 'PENDING').map((inv) => (
                      <div key={inv.id} className="flex items-center justify-between rounded-lg bg-muted px-3 py-2.5">
                        <div>
                          <p className="text-sm text-foreground">{inv.receiver?.name ?? inv.receiver?.email}</p>
                          <p className="text-xs text-muted-foreground">Expires {formatDate(inv.expiresAt)}</p>
                        </div>
                        <button
                          onClick={() => handleRevokeInvite(inv.id)}
                          className="rounded p-1 text-muted-foreground hover:text-red-600 transition-colors"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Leave team */}
          {!isLeader && (
            <ConfirmDialog
              trigger={
                <button className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-sm font-medium text-red-300 hover:bg-red-500/20 transition-colors">
                  Leave Team
                </button>
              }
              title="Leave this team?"
              description="You will be removed from the team and will need to rejoin or create a new team."
              confirmLabel="Leave Team"
              variant="danger"
              onConfirm={handleLeaveTeam}
            />
          )}
        </div>
      )}
    </AppShell>
  );
}
