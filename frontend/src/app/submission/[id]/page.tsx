'use client';

import { useState, useEffect, use, useCallback } from 'react';
import Link from 'next/link';
import { GitBranch, ExternalLink, FileText, Lock, Edit3, Loader2, X, Plus } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { getSubmission, updateSubmission, finalizeSubmission } from '@/lib/services/submission.service';
import { toast } from '@/store/toastStore';
import { useAuthStore } from '@/store/authStore';
import { formatDateTime, getVideoEmbedUrl, formatFileSize } from '@/lib/utils';
import type { Submission } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

export default function SubmissionPage({ params }: Props) {
  const { id } = use(params);
  const { user } = useAuthStore();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [skillInput, setSkillInput] = useState('');
  const [form, setForm] = useState({ projectTitle: '', description: '', githubLink: '', demoVideoUrl: '', techStack: [] as string[] });

  useEffect(() => {
    async function load() {
      try {
        const sub = await getSubmission(id);
        setSubmission(sub);
        setForm({ projectTitle: sub.projectTitle, description: sub.description, githubLink: sub.githubLink ?? '', demoVideoUrl: sub.demoVideoUrl ?? '', techStack: sub.techStack });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  const saveAsDraft = useCallback(async () => {
    if (!submission) return;
    setSaving(true);
    try {
      const updated = await updateSubmission(submission.id, { ...form, isDraft: true });
      setSubmission(updated);
      toast.success('Draft saved');
    } catch (e) {
      toast.error('Could not save', e instanceof Error ? e.message : undefined);
    } finally {
      setSaving(false);
    }
  }, [submission, form]);

  async function handleFinalize() {
    if (!submission) return;
    setSaving(true);
    try {
      const updated = await finalizeSubmission(submission.id);
      setSubmission(updated);
      setEditing(false);
      toast.success('Submission finalized', 'Your project has been submitted for judging.');
    } catch (e) {
      toast.error('Could not submit', e instanceof Error ? e.message : undefined);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <AppShell><LoadingState variant="spinner" /></AppShell>;
  if (!submission) {
    return (
      <AppShell>
        <EmptyState icon={FileText} title="Submission not found" description="This submission doesn't exist or you don't have access to it." />
      </AppShell>
    );
  }

  const embedUrl = submission.demoVideoUrl ? getVideoEmbedUrl(submission.demoVideoUrl) : null;

  return (
    <AppShell>
      <PageHeader
        title={editing ? 'Edit Submission' : submission.projectTitle}
        description={submission.team?.name ? `by ${submission.team.name}` : undefined}
        breadcrumbs={[{ label: 'Team', href: '/team' }, { label: 'Submission' }]}
        actions={
          !submission.isLocked && !editing ? (
            <button
              onClick={() => setEditing(true)}
              className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <Edit3 className="size-4" /> Edit
            </button>
          ) : undefined
        }
      />

      {/* Status banner */}
      <div className={`mb-5 flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium border ${submission.isLocked ? 'bg-muted text-muted-foreground border-border' : submission.isDraft ? 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30' : 'bg-green-500/10 text-green-600 dark:text-green-300 border-green-500/30'}`}>
        {submission.isLocked ? <Lock className="size-4" /> : <FileText className="size-4" />}
        {submission.isLocked ? 'Submission locked' : submission.isDraft ? 'Draft — not yet submitted' : `Submitted ${submission.submittedAt ? formatDateTime(submission.submittedAt) : ''}`}
      </div>

      {editing ? (
        <div className="max-w-2xl space-y-4">
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Project Title</label>
              <input type="text" value={form.projectTitle} onChange={(e) => setForm((f) => ({ ...f, projectTitle: e.target.value }))} className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
              <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={6} className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">GitHub Link</label>
              <input type="url" value={form.githubLink} onChange={(e) => setForm((f) => ({ ...f, githubLink: e.target.value }))} className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="https://github.com/..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Demo Video URL</label>
              <input type="url" value={form.demoVideoUrl} onChange={(e) => setForm((f) => ({ ...f, demoVideoUrl: e.target.value }))} className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="https://youtube.com/... or loom.com/..." />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Tech Stack</label>
              <div className="flex gap-2">
                <input type="text" value={skillInput} onChange={(e) => setSkillInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (skillInput.trim()) { setForm((f) => ({ ...f, techStack: [...f.techStack, skillInput.trim()] })); setSkillInput(''); } } }} className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" placeholder="Add technology" />
                <button type="button" onClick={() => { if (skillInput.trim()) { setForm((f) => ({ ...f, techStack: [...f.techStack, skillInput.trim()] })); setSkillInput(''); } }} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted transition-colors"><Plus className="size-4" /></button>
              </div>
              {form.techStack.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {form.techStack.map((t) => (
                    <span key={t} className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">
                      {t}
                      <button onClick={() => setForm((f) => ({ ...f, techStack: f.techStack.filter((x) => x !== t) }))} className="hover:text-red-400"><X className="size-3" /></button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <button onClick={() => setEditing(false)} className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors">Cancel</button>
            <button onClick={saveAsDraft} disabled={saving} className="flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors disabled:opacity-50">
              {saving && <Loader2 className="size-4 animate-spin" />} Save Draft
            </button>
            <button onClick={handleFinalize} disabled={saving} className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50">
              {saving && <Loader2 className="size-4 animate-spin" />} Submit Final
            </button>
          </div>
        </div>
      ) : (
        <div className="max-w-2xl space-y-5">
          {/* Project info */}
          <div className="rounded-xl border border-border bg-card p-5 space-y-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">{submission.projectTitle}</h2>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{submission.description}</p>
            </div>

            {submission.techStack.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {submission.techStack.map((t) => (
                  <span key={t} className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{t}</span>
                ))}
              </div>
            )}

            <div className="flex gap-3 flex-wrap">
              {submission.githubLink && (
                <a href={submission.githubLink} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                  <GitBranch className="size-4" /> View Code
                </a>
              )}
              {submission.demoVideoUrl && (
                <a href={submission.demoVideoUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors">
                  <ExternalLink className="size-4" /> Demo Video
                </a>
              )}
            </div>

            {embedUrl && (
              <div className="aspect-video rounded-lg overflow-hidden bg-black">
                <iframe src={embedUrl} className="w-full h-full" allowFullScreen />
              </div>
            )}
          </div>

          {/* Files */}
          {submission.files && submission.files.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Uploaded Files</h3>
              <div className="space-y-2">
                {submission.files.map((f) => (
                  <a key={f.id} href={f.fileUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 hover:bg-muted transition-colors">
                    <FileText className="size-4 text-muted-foreground flex-shrink-0" />
                    <span className="flex-1 text-sm text-foreground truncate">{f.fileName}</span>
                    <span className="text-xs text-muted-foreground">{formatFileSize(f.fileSize)}</span>
                    <ExternalLink className="size-3.5 text-muted-foreground" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Scores and feedback */}
          {submission.scores && submission.scores.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Scores</h3>
              {submission.scores.map((score) => (
                <div key={score.id} className="space-y-2">
                  <div className="grid grid-cols-5 gap-2">
                    {[['Innovation', score.innovation], ['Technical', score.technicalComplexity], ['UI/UX', score.uiUx], ['Scale', score.scalability], ['Presentation', score.presentation]].map(([label, val]) => (
                      <div key={String(label)} className="text-center rounded-lg bg-muted p-2">
                        <p className="text-xs text-muted-foreground">{label}</p>
                        <p className="text-lg font-bold text-foreground">{val}</p>
                      </div>
                    ))}
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-muted-foreground">Total: </span>
                    <span className="font-bold text-primary">{score.total}/50</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {submission.feedbacks && submission.feedbacks.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Judge Feedback</h3>
              {submission.feedbacks.map((fb) => (
                <div key={fb.id} className="rounded-lg bg-muted p-4 text-sm text-muted-foreground leading-relaxed">
                  {fb.text}
                  {fb.judge && <p className="mt-2 text-xs font-medium text-foreground">— {fb.judge.name}</p>}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
}
