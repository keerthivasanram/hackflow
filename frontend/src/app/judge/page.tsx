'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { CheckCircle2, Circle, ClipboardList } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { getAssignedProjects, getJudgeEvents } from '@/lib/services/judge.service';
import type { JudgeProject, JudgeEvent } from '@/lib/services/judge.service';

export default function JudgeDashboardPage() {
  const [projects, setProjects] = useState<JudgeProject[]>([]);
  const [events, setEvents] = useState<JudgeEvent[]>([]);
  const [eventId, setEventId] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  // Load the list of events the judge can review (once).
  useEffect(() => {
    getJudgeEvents().then(setEvents).catch(() => setEvents([]));
  }, []);

  // Load projects for the selected event (or all).
  useEffect(() => {
    let active = true;
    setLoading(true);
    async function load() {
      try {
        const data = await getAssignedProjects(eventId === 'ALL' ? undefined : eventId);
        if (active) setProjects(data);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [eventId]);

  if (loading && projects.length === 0) return <AppShell><LoadingState variant="page" /></AppShell>;

  const scored = projects.filter((p) => p.isScored).length;
  const pending = projects.length - scored;

  return (
    <AppShell>
      <PageHeader
        title="Review Projects"
        description="Score and provide feedback for assigned hackathon submissions."
      />

      {/* Event filter — review submissions per event */}
      {events.length > 0 && (
        <div className="mb-5 flex items-center gap-2">
          <label htmlFor="judge-event" className="text-xs font-medium text-muted-foreground">Event</label>
          <select
            id="judge-event"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="rounded-lg border border-border bg-input px-3 py-1.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          >
            <option value="ALL">All events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.title}</option>
            ))}
          </select>
        </div>
      )}

      {/* Summary stats */}
      {projects.length > 0 && (
        <div className="mb-6 grid grid-cols-3 gap-3 max-w-lg">
          {[
            { label: 'Assigned', value: projects.length, color: 'text-foreground' },
            { label: 'Scored', value: scored, color: 'text-green-400' },
            { label: 'Pending', value: pending, color: pending > 0 ? 'text-amber-400' : 'text-muted-foreground' },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-border bg-card p-4 text-center">
              <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {projects.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments yet"
          description="You haven't been assigned to judge any submissions yet. Check back later."
        />
      ) : (
        <div className="max-w-3xl rounded-xl border border-border bg-card overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="font-semibold text-foreground">Assigned Projects</h2>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${pending === 0 ? 'bg-green-500/10 text-green-400' : 'bg-amber-500/10 text-amber-400'}`}>
              {scored}/{projects.length} scored
            </span>
          </div>
          <div className="divide-y divide-border">
            {projects.map((p) => (
              <Link
                key={p.submission.id}
                href={`/judge/${p.submission.id}`}
                className="flex items-center gap-4 px-5 py-3.5 hover:bg-muted/50 transition-colors"
              >
                {p.isScored ? (
                  <CheckCircle2 className="size-5 text-green-400 shrink-0" />
                ) : (
                  <Circle className="size-5 text-muted-foreground shrink-0" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{p.submission.projectTitle}</p>
                  {p.submission.team && (
                    <p className="text-xs text-muted-foreground">by {p.submission.team.name}</p>
                  )}
                </div>
                {p.submission.techStack && p.submission.techStack.length > 0 && (
                  <div className="hidden sm:flex gap-1 shrink-0">
                    {p.submission.techStack.slice(0, 2).map((t) => (
                      <span key={t} className="rounded-full bg-brand-soft px-2 py-0.5 text-xs text-primary">{t}</span>
                    ))}
                    {p.submission.techStack.length > 2 && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        +{p.submission.techStack.length - 2}
                      </span>
                    )}
                  </div>
                )}
                {p.isScored && p.score && (
                  <span className="shrink-0 text-sm font-bold text-primary tabular-nums">
                    {p.score.total}<span className="text-xs text-muted-foreground font-normal">/50</span>
                  </span>
                )}
                <span className={`shrink-0 text-xs font-medium ${p.isScored ? 'text-green-400' : 'text-amber-400'}`}>
                  {p.isScored ? 'Scored' : 'Review →'}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </AppShell>
  );
}
