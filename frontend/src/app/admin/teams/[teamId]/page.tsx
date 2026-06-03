'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, Link2, Play, FileText, Lock,
  Star, Calendar, Users, CheckCircle2, Clock,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/common/LoadingState';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { StatusBadge } from '@/components/common/StatusBadge';
import { getAdminTeamDetail, type AdminTeamDetail } from '@/lib/services/admin.service';
import { cn } from '@/lib/utils';
import type { RegistrationStatus } from '@/lib/types';

const REG_STATUS: Record<RegistrationStatus, { label: string; cls: string }> = {
  PENDING:    { label: 'Pending',    cls: 'bg-amber-500/10 text-amber-300 border-amber-500/30' },
  APPROVED:   { label: 'Approved',   cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
  WAITLISTED: { label: 'Waitlisted', cls: 'bg-blue-500/10 text-blue-300 border-blue-500/30' },
  REJECTED:   { label: 'Rejected',   cls: 'bg-red-500/10 text-red-300 border-red-500/30' },
  WITHDRAWN:  { label: 'Withdrawn',  cls: 'bg-muted text-muted-foreground border-border' },
};

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-border bg-card shadow-card p-4', className)}>
      {children}
    </div>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-[11px] font-semibold tracking-widest uppercase text-muted-foreground mb-3">
      {children}
    </h3>
  );
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface Props { params: Promise<{ teamId: string }> }

export default function AdminTeamDetailPage({ params }: Props) {
  const { teamId } = use(params);
  const [team, setTeam] = useState<AdminTeamDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAdminTeamDetail(teamId).then(setTeam).finally(() => setLoading(false));
  }, [teamId]);

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;
  if (!team) return null;

  const leader = team.members.find((m) => m.isLeader);
  const sub = team.submission;

  return (
    <AppShell>
      {/* Back */}
      <Link
        href="/admin/teams"
        className="mb-4 inline-flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="size-3.5" /> Back to Teams
      </Link>

      {/* Page header */}
      <div className="flex items-start justify-between mb-5 gap-4">
        <div>
          {/* Breadcrumbs */}
          <p className="text-[11px] font-semibold tracking-widest uppercase text-muted-foreground mb-1">
            Admin › Teams › {team.name}
          </p>
          <h1 className="text-xl font-bold text-foreground leading-tight">{team.name}</h1>
          <div className="mt-1.5 flex items-center gap-2 flex-wrap">
            {team.hackathon && <StatusBadge status={team.hackathon.status} size="sm" />}
            <span className={cn('rounded border px-2 py-0.5 text-[10px] font-medium', REG_STATUS[team.registrationStatus].cls)}>
              {REG_STATUS[team.registrationStatus].label}
            </span>
            {team.isOpen && (
              <span className="rounded border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 text-[10px] font-medium text-blue-300">
                Open
              </span>
            )}
            {team.isComplete && (
              <span className="rounded border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                Full
              </span>
            )}
          </div>
        </div>
        {leader && (
          <div className="flex items-center gap-2 text-right flex-shrink-0">
            <div className="text-right">
              <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Leader</p>
              <p className="text-[12px] font-semibold text-foreground">{leader.user.name}</p>
            </div>
            <AvatarWithFallback name={leader.user.name} avatarUrl={leader.user.avatarUrl} size="sm" />
          </div>
        )}
      </div>

      {/* Two-column layout */}
      <div className="grid gap-3 lg:grid-cols-[1fr_280px]">

        {/* ── Left column ── */}
        <div className="space-y-3 min-w-0">

          {/* Submission card */}
          <Panel>
            <SectionTitle>Submission</SectionTitle>
            {sub ? (
              <div className="space-y-3">
                {/* Title + status badges */}
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base font-bold text-foreground leading-tight">{sub.projectTitle}</h2>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {sub.isLocked && (
                      <span className="flex items-center gap-1 rounded border border-border bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                        <Lock className="size-2.5" /> Locked
                      </span>
                    )}
                    {sub.isDraft && (
                      <span className="flex items-center gap-1 rounded border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                        <FileText className="size-2.5" /> Draft
                      </span>
                    )}
                    {!sub.isDraft && !sub.isLocked && (
                      <span className="flex items-center gap-1 rounded border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                        <CheckCircle2 className="size-2.5" /> Submitted
                      </span>
                    )}
                  </div>
                </div>

                {/* Description */}
                <p className="text-[12px] text-muted-foreground leading-relaxed">{sub.description}</p>

                {/* Tech stack */}
                {sub.techStack.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {sub.techStack.map((tech) => (
                      <span key={tech} className="rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                        {tech}
                      </span>
                    ))}
                  </div>
                )}

                {/* Links */}
                <div className="flex items-center gap-3 pt-1">
                  {sub.githubLink && (
                    <a
                      href={sub.githubLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted hover:border-border transition-all"
                    >
                      <Link2 className="size-3.5" /> GitHub
                    </a>
                  )}
                  {sub.demoVideoUrl && (
                    <a
                      href={sub.demoVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-[11px] font-medium text-foreground hover:bg-muted hover:border-border transition-all"
                    >
                      <Play className="size-3.5" /> Demo Video
                    </a>
                  )}
                </div>

                {/* Files */}
                {sub.files && sub.files.length > 0 && (
                  <div className="pt-1 border-t border-border space-y-1.5">
                    <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2">Attachments</p>
                    {sub.files.map((f) => (
                      <a
                        key={f.id}
                        href={f.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-md border border-border surface-inset px-3 py-2 hover:border-border hover:bg-muted/60 transition-all"
                      >
                        <FileText className="size-3.5 text-muted-foreground flex-shrink-0" />
                        <span className="flex-1 text-[11px] font-medium text-foreground truncate">{f.name ?? f.fileName}</span>
                        <span className="text-[10px] text-muted-foreground">{formatBytes(f.size ?? f.fileSize ?? 0)}</span>
                      </a>
                    ))}
                  </div>
                )}

                {/* Submitted at */}
                {sub.submittedAt && (
                  <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-1">
                    <Clock className="size-3" />
                    Submitted {new Date(sub.submittedAt).toLocaleString()}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex size-10 items-center justify-center rounded-full border border-border surface-inset mb-3">
                  <FileText className="size-4 text-muted-foreground" />
                </div>
                <p className="text-[12px] font-medium text-muted-foreground">No submission yet</p>
                <p className="text-[11px] text-muted-foreground mt-1">This team hasn't submitted a project.</p>
              </div>
            )}
          </Panel>

          {/* Judge scores card */}
          {team.scores && team.scores.length > 0 && (
            <Panel>
              <SectionTitle>Judge Scores</SectionTitle>
              <div className="divide-y divide-border">
                {team.scores.map((score) => (
                  <div key={score.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <AvatarWithFallback name={score.judge?.name ?? 'Judge'} size="xs" />
                        <span className="text-[12px] font-semibold text-foreground">{score.judge?.name ?? 'Judge'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1">
                        <Star className="size-3 text-primary" />
                        <span className="text-[12px] font-bold text-primary tabular-nums">{score.total}</span>
                        <span className="text-[10px] text-muted-foreground">/ 50</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {[
                        { label: 'Innovation',   val: score.innovation },
                        { label: 'Technical',    val: score.technicalComplexity },
                        { label: 'UI / UX',      val: score.uiUx },
                        { label: 'Scalability',  val: score.scalability },
                        { label: 'Presentation', val: score.presentation },
                      ].map(({ label, val }) => (
                        <div key={label} className="rounded-md border border-border surface-inset px-2 py-1.5 text-center">
                          <p className="text-[13px] font-bold text-foreground tabular-nums">{val}</p>
                          <p className="text-[9px] text-muted-foreground leading-tight mt-0.5">{label}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>

        {/* ── Right column ── */}
        <div className="space-y-3">

          {/* Members card */}
          <Panel>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">Members</h3>
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Users className="size-3" /> {team.members.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {team.members.map((member) => (
                <div key={member.id} className="flex items-start gap-2.5">
                  <AvatarWithFallback name={member.user.name} avatarUrl={member.user.avatarUrl} size="sm" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-[12px] font-semibold text-foreground leading-tight">{member.user.name}</p>
                      {member.isLeader && (
                        <span className="text-[9px] font-bold tracking-wider uppercase text-primary border border-primary/30 rounded px-1 py-px">
                          Leader
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">{member.user.email}</p>
                    {member.user.skills && member.user.skills.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {member.user.skills.slice(0, 3).map((s) => (
                          <span key={s} className="rounded border border-border bg-muted px-1.5 py-px text-[9px] text-muted-foreground">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1">
                      <Calendar className="size-2.5" />
                      Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          {/* Team info card */}
          <Panel>
            <SectionTitle>Team Info</SectionTitle>
            <div className="space-y-2.5">
              {/* Hackathon */}
              {team.hackathon && (
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] text-muted-foreground flex-shrink-0">Event</span>
                  <Link
                    href={`/hackathon/${team.hackathonId}`}
                    className="text-[11px] font-medium text-primary hover:text-primary/80 text-right transition-colors truncate max-w-[160px]"
                  >
                    {team.hackathon.title}
                  </Link>
                </div>
              )}

              {/* Registration status */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">Registration</span>
                <span className={cn('rounded border px-2 py-0.5 text-[10px] font-medium', REG_STATUS[team.registrationStatus].cls)}>
                  {REG_STATUS[team.registrationStatus].label}
                </span>
              </div>

              {/* Open / closed */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">Open to join</span>
                <span className={cn('text-[11px] font-semibold', team.isOpen ? 'text-blue-300' : 'text-muted-foreground')}>
                  {team.isOpen ? 'Yes' : 'No'}
                </span>
              </div>

              {/* Complete */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">Team full</span>
                <span className={cn('text-[11px] font-semibold', team.isComplete ? 'text-primary' : 'text-muted-foreground')}>
                  {team.isComplete ? 'Yes' : 'No'}
                </span>
              </div>

              {/* Created */}
              <div className="flex items-center justify-between pt-1 border-t border-border">
                <span className="text-[11px] text-muted-foreground">Created</span>
                <span className="text-[11px] text-muted-foreground">
                  {new Date(team.createdAt).toLocaleDateString()}
                </span>
              </div>

              {/* Team ID */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-muted-foreground">Team ID</span>
                <span className="text-[10px] font-mono text-muted-foreground">{team.id}</span>
              </div>
            </div>
          </Panel>

        </div>
      </div>
    </AppShell>
  );
}
