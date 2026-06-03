'use client';

import { GitBranch, ExternalLink, FileText } from 'lucide-react';
import { formatFileSize, getVideoEmbedUrl } from '@/lib/utils';
import type { Submission } from '@/lib/types';

interface Props {
  submission: Submission;
}

export function ProjectReviewCard({ submission }: Props) {
  const embedUrl = submission.demoVideoUrl ? getVideoEmbedUrl(submission.demoVideoUrl) : null;

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-foreground">{submission.projectTitle}</h2>
            {submission.team && (
              <p className="text-sm text-muted-foreground mt-0.5">by {submission.team.name}</p>
            )}
          </div>
          {submission.averageScore !== undefined && submission.averageScore !== null && (
            <div className="shrink-0 rounded-lg bg-primary/10 px-3 py-2 text-center">
              <p className="text-xs text-muted-foreground">Avg. Score</p>
              <p className="text-xl font-bold text-primary">{submission.averageScore.toFixed(1)}</p>
            </div>
          )}
        </div>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{submission.description}</p>
      </div>

      {submission.techStack && submission.techStack.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {submission.techStack.map((t) => (
            <span key={t} className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{t}</span>
          ))}
        </div>
      )}

      <div className="flex gap-3 flex-wrap">
        {submission.githubLink && (
          <a
            href={submission.githubLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors"
          >
            <GitBranch className="size-4" /> View Code
          </a>
        )}
        {submission.demoVideoUrl && !embedUrl && (
          <a
            href={submission.demoVideoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground hover:bg-muted transition-colors"
          >
            <ExternalLink className="size-4" /> Demo Video
          </a>
        )}
      </div>

      {embedUrl && (
        <div className="aspect-video rounded-lg overflow-hidden bg-black">
          <iframe src={embedUrl} className="w-full h-full" allowFullScreen title="Demo video" />
        </div>
      )}

      {submission.files && submission.files.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-2">Attached Files</p>
          <div className="space-y-2">
            {submission.files.map((f) => (
              <a
                key={f.id}
                href={f.url ?? f.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 rounded-lg border border-border px-3 py-2.5 hover:bg-muted transition-colors"
              >
                <FileText className="size-4 text-muted-foreground shrink-0" />
                <span className="flex-1 text-sm text-foreground truncate">{f.name ?? f.fileName}</span>
                <span className="text-xs text-muted-foreground">{formatFileSize(f.size ?? f.fileSize ?? 0)}</span>
                <ExternalLink className="size-3.5 text-muted-foreground" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
