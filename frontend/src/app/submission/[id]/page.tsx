'use client';

import { useState, useEffect, use, useCallback } from 'react';
import Link from 'next/link';
import {
  GitBranch, ExternalLink, FileText, Lock, Edit3, Loader2, X, Plus,
  ArrowLeft, CheckCircle, Sparkles, Upload, Trash2,
} from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { CountUp } from '@/components/common/Counters';
import { getSubmission, updateSubmission, finalizeSubmission, uploadFile, attachFileToSubmission, detachFileFromSubmission } from '@/lib/services/submission.service';
import { absoluteUploadUrl } from '@/lib/api';
import { toast } from '@/store/toastStore';
import { formatDateTime, getVideoEmbedUrl, formatFileSize } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { Submission } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

const INPUT_CLASS = 'w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20';

export default function SubmissionPage({ params }: Props) {
  const { id } = use(params);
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
        setForm({
          projectTitle: sub.projectTitle,
          description: sub.description,
          githubLink: sub.githubLink ?? '',
          demoVideoUrl: sub.demoVideoUrl ?? '',
          techStack: sub.techStack,
        });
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

  if (loading) return <BrowseShell><LoadingState variant="spinner" /></BrowseShell>;
  if (!submission) {
    return (
      <BrowseShell>
        <EmptyState icon={FileText} title="Submission not found" description="This submission doesn't exist or you don't have access to it." />
      </BrowseShell>
    );
  }

  const embedUrl = submission.demoVideoUrl ? getVideoEmbedUrl(submission.demoVideoUrl) : null;

  // Status modeling
  const isLocked    = submission.isLocked;
  const isSubmitted = !submission.isDraft && !isLocked;
  const isDraft     = submission.isDraft && !isLocked;

  const statusPill = isLocked
    ? { cls: 'border-border bg-muted text-muted-foreground', icon: Lock,          label: 'Locked' }
    : isSubmitted
      ? { cls: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', icon: CheckCircle, label: 'Submitted' }
      : { cls: 'border-amber-500/40   bg-amber-500/10   text-amber-700   dark:text-amber-300',   icon: FileText,    label: 'Draft' };

  const StatusIcon = statusPill.icon;

  return (
    <BrowseShell wide>
      {/* ── Hero ──────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden -mx-4 sm:-mx-6 lg:-mx-8 px-4 pt-2 pb-8 sm:px-6 lg:px-8 mb-6">
        <div className="absolute inset-0 mesh-hero opacity-80 pointer-events-none" />
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />

        <div className="relative mx-auto max-w-5xl">
          <Link href="/team" className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="size-3.5" /> Back to team
          </Link>

          <div className="mt-5 flex flex-wrap items-center gap-2 mb-4">
            <span className={cn('inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase', statusPill.cls)}>
              <StatusIcon className="size-3" /> {statusPill.label}
            </span>
            {submission.team?.name && (
              <span className="inline-block rounded-md border border-border bg-card/70 backdrop-blur px-2 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-foreground">
                Team · {submission.team.name}
              </span>
            )}
            {isSubmitted && submission.submittedAt && (
              <span className="text-xs font-mono text-muted-foreground">submitted {formatDateTime(submission.submittedAt)}</span>
            )}
          </div>

          <h1 className="text-display text-4xl sm:text-5xl text-foreground leading-[1.05]">
            {editing
              ? <>Edit <span className="text-gradient-electric">submission</span></>
              : submission.projectTitle
            }
          </h1>

          {!isLocked && !editing && (
            <div className="mt-5">
              <button
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold text-foreground hover:border-primary/60 hover:bg-muted transition-all"
              >
                <Edit3 className="size-4" /> Edit submission
              </button>
            </div>
          )}
        </div>
      </section>

      {editing ? (
        // ── Edit mode ────────────────────────────────────────────────
        <div className="mx-auto max-w-2xl space-y-4">
          <div className="rounded-xl border border-border bg-card p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Project title</label>
              <input
                type="text"
                value={form.projectTitle}
                onChange={(e) => setForm((f) => ({ ...f, projectTitle: e.target.value }))}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                rows={6}
                className={`${INPUT_CLASS} resize-none`}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">GitHub link</label>
              <input
                type="url"
                value={form.githubLink}
                onChange={(e) => setForm((f) => ({ ...f, githubLink: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="https://github.com/…"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Demo video URL</label>
              <input
                type="url"
                value={form.demoVideoUrl}
                onChange={(e) => setForm((f) => ({ ...f, demoVideoUrl: e.target.value }))}
                className={INPUT_CLASS}
                placeholder="https://youtube.com/… or loom.com/…"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Tech stack</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (skillInput.trim()) {
                        setForm((f) => ({ ...f, techStack: [...f.techStack, skillInput.trim()] }));
                        setSkillInput('');
                      }
                    }
                  }}
                  className={INPUT_CLASS}
                  placeholder="Add a technology"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (skillInput.trim()) {
                      setForm((f) => ({ ...f, techStack: [...f.techStack, skillInput.trim()] }));
                      setSkillInput('');
                    }
                  }}
                  className="rounded-lg btn-secondary px-3 py-2"
                  aria-label="Add"
                >
                  <Plus className="size-4" />
                </button>
              </div>
              {form.techStack.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {form.techStack.map((t) => (
                    <span key={t} className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                      {t}
                      <button onClick={() => setForm((f) => ({ ...f, techStack: f.techStack.filter((x) => x !== t) }))} className="hover:text-red-500" aria-label={`Remove ${t}`}>
                        <X className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setEditing(false)}
              className="rounded-lg btn-secondary px-4 py-2.5 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              onClick={saveAsDraft}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg btn-secondary px-4 py-2.5 text-sm font-medium disabled:opacity-50"
            >
              {saving && <Loader2 className="size-4 animate-spin" />} Save draft
            </button>
            <button
              onClick={handleFinalize}
              disabled={saving}
              className="flex items-center gap-2 rounded-lg btn-electric px-5 py-2.5 text-sm font-bold disabled:opacity-50 active:scale-[0.98]"
            >
              {saving ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              Submit for judging
            </button>
          </div>
        </div>
      ) : (
        // ── View mode ────────────────────────────────────────────────
        <div className="mx-auto max-w-5xl grid gap-5 lg:grid-cols-[1fr_300px]">

          <div className="space-y-5">
            {/* Brief */}
            <div className="rounded-xl border border-border bg-card p-6">
              <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-3">// Brief</p>
              <p className="text-sm sm:text-base text-foreground leading-relaxed whitespace-pre-line">{submission.description}</p>

              {submission.techStack.length > 0 && (
                <div className="mt-5 pt-5 border-t border-border">
                  <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-2">Stack</p>
                  <div className="flex flex-wrap gap-1.5">
                    {submission.techStack.map((t) => (
                      <span key={t} className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(submission.githubLink || submission.demoVideoUrl) && (
                <div className="mt-5 pt-5 border-t border-border flex flex-wrap gap-3">
                  {submission.githubLink && (
                    <a
                      href={submission.githubLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground hover:border-primary/60 hover:bg-muted transition-all"
                    >
                      <GitBranch className="size-4" /> View code
                    </a>
                  )}
                  {submission.demoVideoUrl && (
                    <a
                      href={submission.demoVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm font-semibold text-foreground hover:border-primary/60 hover:bg-muted transition-all"
                    >
                      <ExternalLink className="size-4" /> Demo video
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Video embed */}
            {embedUrl && (
              <div className="aspect-video overflow-hidden rounded-xl border border-border bg-black">
                <iframe src={embedUrl} className="w-full h-full" allowFullScreen />
              </div>
            )}

            {/* Files — combined view: existing attachments + upload (when not locked) */}
            <FilesPanel
              submission={submission}
              canEdit={!isLocked}
              onChange={setSubmission}
            />

            {/* Judge feedback */}
            {submission.feedbacks && submission.feedbacks.length > 0 && (
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground mb-3">Judge feedback</p>
                <div className="space-y-3">
                  {submission.feedbacks.map((fb) => (
                    <div key={fb.id} className="rounded-lg surface-inset border border-border/60 p-4 text-sm text-foreground leading-relaxed">
                      <p className="whitespace-pre-line">{fb.text}</p>
                      {fb.judge && <p className="mt-2 text-xs font-mono text-muted-foreground">— {fb.judge.name}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── Scores rail ──────────────────────────────────────── */}
          <aside className="space-y-3">
            {submission.scores && submission.scores.length > 0 ? (
              submission.scores.map((score) => (
                <div key={score.id} className="rounded-xl border border-border bg-card overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-foreground">Judge score</p>
                    <span className="text-display tabular text-base text-gradient-electric">
                      <CountUp to={score.total} />
                      <span className="text-xs text-muted-foreground font-normal ml-1">/50</span>
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 p-3">
                    {[
                      ['Innovation',   score.innovation],
                      ['Technical',    score.technicalComplexity],
                      ['UI/UX',        score.uiUx],
                      ['Scale',        score.scalability],
                      ['Presentation', score.presentation],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="rounded-lg surface-inset border border-border/60 p-2 text-center">
                        <p className="text-[10px] font-bold tracking-wider uppercase text-muted-foreground">{label}</p>
                        <p className="mt-1 text-display tabular text-base text-foreground">{val}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-card p-5 text-center">
                <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">// Scores</p>
                <p className="mt-2 text-sm text-foreground font-bold">Not yet scored</p>
                <p className="mt-1 text-xs text-muted-foreground">Judge results appear here once scoring is complete.</p>
              </div>
            )}
          </aside>
        </div>
      )}
    </BrowseShell>
  );
}

// ── Files panel ────────────────────────────────────────────────────
// Renders attached files + an upload control. Backend gates writes on lifecycle
// + lock state, so the UI just shows the picker when the parent says we can edit.
function FilesPanel({ submission, canEdit, onChange }: {
  submission: Submission;
  canEdit: boolean;
  onChange: (s: Submission) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const files = submission.files ?? [];

  async function handlePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setUploading(true);
    try {
      const ref = await uploadFile(file, 'submission');
      const updated = await attachFileToSubmission(submission.id, ref);
      onChange(updated);
      toast.success('File attached', file.name);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed';
      setError(msg);
      toast.error('Upload failed', msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  }

  async function handleRemove(fileId: string) {
    if (!confirm('Remove this file?')) return;
    try {
      const updated = await detachFileFromSubmission(submission.id, fileId);
      onChange(updated);
    } catch (err) {
      toast.error('Could not remove', err instanceof Error ? err.message : undefined);
    }
  }

  if (files.length === 0 && !canEdit) return null;

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="text-[10px] font-bold tracking-[0.18em] uppercase text-muted-foreground">
          Attachments {files.length > 0 && <span className="text-foreground">· {files.length}</span>}
        </p>
        {canEdit && (
          <label className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-bold tracking-wider uppercase text-primary hover:bg-primary/15 cursor-pointer">
            {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
            {uploading ? 'Uploading…' : 'Upload file'}
            <input type="file" className="sr-only" onChange={handlePick} disabled={uploading} />
          </label>
        )}
      </div>

      {error && (
        <p className="mb-3 rounded-md border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
          {error}
        </p>
      )}

      {files.length === 0 ? (
        <p className="text-xs text-muted-foreground italic px-2 py-4 text-center">
          No files yet. Upload PDFs, slides, screenshots, demo clips, or a zipped repo.
        </p>
      ) : (
        <div className="space-y-1.5">
          {files.map((f) => {
            const url = absoluteUploadUrl(f.url ?? f.fileUrl);
            const name = f.name ?? f.fileName ?? 'file';
            const size = f.size ?? f.fileSize ?? 0;
            return (
              <div key={f.id} className="flex items-center gap-3 rounded-lg border border-border surface-inset px-3 py-2.5 group">
                <FileText className="size-4 text-muted-foreground flex-shrink-0" />
                <a href={url} target="_blank" rel="noopener noreferrer" className="flex-1 text-sm text-foreground truncate font-mono hover:text-primary transition-colors">
                  {name}
                </a>
                <span className="text-xs text-muted-foreground tabular flex-shrink-0">{formatFileSize(size)}</span>
                <a href={url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground" aria-label="Open">
                  <ExternalLink className="size-3.5" />
                </a>
                {canEdit && (
                  <button
                    onClick={() => handleRemove(f.id)}
                    className="opacity-0 group-hover:opacity-100 text-red-600 hover:bg-red-500/10 rounded p-1 transition-all"
                    aria-label="Remove"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {canEdit && (
        <p className="mt-3 text-[11px] text-muted-foreground">
          Max 25 MB per file. Allowed: PDF, ZIP, DOCX, PPTX, MD, TXT, PNG, JPG, GIF, WEBP, SVG, MP4, WEBM.
        </p>
      )}
    </div>
  );
}
