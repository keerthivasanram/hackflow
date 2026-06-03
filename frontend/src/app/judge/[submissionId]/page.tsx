'use client';

import { useState, useEffect, use } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { ProjectReviewCard } from '@/components/judge/ProjectReviewCard';
import { ScoringForm } from '@/components/judge/ScoringForm';
import { FeedbackForm } from '@/components/judge/FeedbackForm';
import { ScoringCriteria } from '@/components/judge/ScoringCriteria';
import { ClipboardList, AlertTriangle, Lock } from 'lucide-react';
import { getSubmissionForJudge, submitScore, updateScore, submitFeedback } from '@/lib/services/judge.service';
import { toast } from '@/store/toastStore';
import type { Submission, Score, Feedback } from '@/lib/types';
import type { ScoreValues } from '@/components/judge/ScoringForm';

interface Props { params: Promise<{ submissionId: string }> }

export default function JudgeReviewPage({ params }: Props) {
  const { submissionId } = use(params);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [myScore, setMyScore] = useState<Score | null>(null);
  const [myFeedback, setMyFeedback] = useState<Feedback | null>(null);
  const [loading, setLoading] = useState(true);
  const [editingScore, setEditingScore] = useState(false);
  const [scoringOpen, setScoringOpen] = useState(true);
  const [eventStatus, setEventStatus] = useState<string | undefined>();
  const [ownOrgBias, setOwnOrgBias] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const data = await getSubmissionForJudge(submissionId);
        const anyData = data as unknown as {
          submission?: Submission; score?: Score; feedback?: Feedback;
          scoringOpen?: boolean; eventStatus?: string; ownOrgBias?: boolean;
        };
        const sub = anyData.submission ?? (data as unknown as Submission);
        setSubmission(sub);
        setMyScore(anyData.score ?? null);
        setMyFeedback(anyData.feedback ?? null);
        setScoringOpen(anyData.scoringOpen !== false);
        setEventStatus(anyData.eventStatus);
        setOwnOrgBias(!!anyData.ownOrgBias);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [submissionId]);

  async function handleScoreSubmit(values: ScoreValues) {
    if (!submission) return;
    const total = values.innovation + values.technicalComplexity + values.uiUx + values.scalability + values.presentation;
    try {
      const saved = myScore
        ? await updateScore(submission.id, { ...values, total })
        : await submitScore(submission.id, { ...values, total });
      setMyScore(saved);
      setEditingScore(false);
      toast.success('Score saved', `${total}/50 recorded for ${submission.projectTitle}.`);
    } catch (e) {
      toast.error('Could not save score', e instanceof Error ? e.message : undefined);
    }
  }

  async function handleFeedbackSubmit(text: string) {
    if (!submission) return;
    try {
      const result = await submitFeedback(submission.id, text);
      setMyFeedback(result);
      toast.success('Feedback submitted');
    } catch (e) {
      toast.error('Could not submit feedback', e instanceof Error ? e.message : undefined);
    }
  }

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;
  if (!submission) {
    return (
      <AppShell>
        <EmptyState icon={ClipboardList} title="Submission not available" description="This project doesn't exist or isn't assigned to you for review." />
      </AppShell>
    );
  }

  const hasScore = !!myScore;
  const hasFeedback = !!myFeedback;
  const showScoringForm = !hasScore || editingScore;

  return (
    <AppShell>
      <PageHeader
        title="Review Project"
        breadcrumbs={[{ label: 'Judge Dashboard', href: '/judge' }, { label: 'Review' }]}
      />

      {/* Lifecycle + bias banners */}
      {(!scoringOpen || ownOrgBias) && (
        <div className="mb-4 max-w-5xl space-y-2">
          {!scoringOpen && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-700 dark:text-amber-300">
              <Lock className="size-4 mt-0.5 flex-shrink-0" />
              <p>
                <strong>Scoring is closed for this event</strong>
                {eventStatus ? ` (status: ${eventStatus})` : ''}.
                You can review the submission but cannot save scores or feedback.
              </p>
            </div>
          )}
          {ownOrgBias && (
            <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-700 dark:text-amber-300">
              <AlertTriangle className="size-4 mt-0.5 flex-shrink-0" />
              <p>
                <strong>Heads up:</strong> this team belongs to your organization.
                Your score will be marked for review.
              </p>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3 max-w-5xl">
        {/* Left: project details + scoring */}
        <div className="lg:col-span-2 space-y-5">
          <ProjectReviewCard submission={submission} />

          {showScoringForm && scoringOpen ? (
            <ScoringForm
              existingScore={myScore}
              onSubmit={handleScoreSubmit}
            />
          ) : (
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground">Your Score</h3>
                {scoringOpen && (
                  <button
                    onClick={() => setEditingScore(true)}
                    className="text-xs text-primary hover:underline"
                  >
                    Edit Score
                  </button>
                )}
              </div>
              <div className="grid grid-cols-5 gap-2 mb-3">
                {([
                  ['Innovation', myScore?.innovation ?? 0],
                  ['Technical', myScore?.technicalComplexity ?? 0],
                  ['UI/UX', myScore?.uiUx ?? 0],
                  ['Scale', myScore?.scalability ?? 0],
                  ['Presentation', myScore?.presentation ?? 0],
                ] as [string, number][]).map(([label, val]) => (
                  <div key={label} className="text-center rounded-lg bg-muted p-2">
                    <p className="text-xs text-muted-foreground">{label}</p>
                    <p className="text-lg font-bold text-foreground">{val}</p>
                  </div>
                ))}
              </div>
              <div className="text-right">
                <span className="text-xs text-muted-foreground">Total: </span>
                <span className="font-bold text-primary text-lg">{myScore?.total ?? 0}/50</span>
              </div>
            </div>
          )}

          {!hasFeedback ? (
            <FeedbackForm onSubmit={handleFeedbackSubmit} />
          ) : (
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-foreground">Your Feedback</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">{myFeedback?.text}</p>
            </div>
          )}
        </div>

        {/* Right: criteria guide */}
        <div className="space-y-4">
          <ScoringCriteria />

          {hasScore && !editingScore && (
            <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-4">
              <p className="text-sm font-semibold text-green-400 mb-1">Scoring complete</p>
              <p className="text-xs text-muted-foreground">You have submitted a score for this project. You can still provide written feedback below.</p>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
