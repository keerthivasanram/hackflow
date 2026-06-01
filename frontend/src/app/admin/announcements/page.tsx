'use client';

import { useState, useEffect } from 'react';
import { Loader2, Megaphone } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { getHackathons, getAnnouncements, createAnnouncement } from '@/lib/services/hackathon.service';
import { toast } from '@/store/toastStore';
import { timeAgo } from '@/lib/utils';
import type { Hackathon, Announcement } from '@/lib/types';

export default function AdminAnnouncementsPage() {
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [selectedHackathon, setSelectedHackathon] = useState<string>('');
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadHackathons() {
      const result = await getHackathons({ status: 'ALL' });
      const list: Hackathon[] = result.data ?? result;
      setHackathons(list);
      if (list.length > 0) setSelectedHackathon(list[0].id);
    }
    loadHackathons();
  }, []);

  useEffect(() => {
    if (!selectedHackathon) return;
    async function load() {
      setLoading(true);
      try {
        const data = await getAnnouncements(selectedHackathon);
        setAnnouncements(data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [selectedHackathon]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim() || !selectedHackathon) return;
    setError('');
    setSubmitting(true);
    try {
      const ann = await createAnnouncement(selectedHackathon, { title: title.trim(), body: body.trim(), isPublished: true });
      setAnnouncements((prev) => [ann, ...prev]);
      setTitle('');
      setBody('');
      toast.success('Announcement posted', 'Participants will see your update.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to post announcement');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Announcements"
        description="Post updates and announcements to hackathon participants."
        breadcrumbs={[{ label: 'Admin', href: '/admin' }, { label: 'Announcements' }]}
      />

      <div className="max-w-2xl space-y-5">
        {/* Hackathon selector */}
        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">Hackathon</label>
          <select
            value={selectedHackathon}
            onChange={(e) => setSelectedHackathon(e.target.value)}
            className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
          >
            {hackathons.map((h) => (
              <option key={h.id} value={h.id}>{h.title}</option>
            ))}
          </select>
        </div>

        {/* Compose form */}
        <form onSubmit={handleSubmit} className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Megaphone className="size-4" /> Post Announcement
          </h3>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Important update for participants..."
              className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Message</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={5}
              placeholder="Write your announcement here..."
              className="w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 resize-none"
            />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={submitting || !title.trim() || !body.trim()}
            className="flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
          >
            {submitting && <Loader2 className="size-4 animate-spin" />}
            Post Announcement
          </button>
        </form>

        {/* Past announcements */}
        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Past Announcements</h3>
          {loading ? (
            <LoadingState variant="list" count={3} />
          ) : announcements.length === 0 ? (
            <p className="text-sm text-muted-foreground">No announcements posted for this hackathon yet.</p>
          ) : (
            <div className="space-y-3">
              {announcements.map((ann) => (
                <div key={ann.id} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Megaphone className="size-4 text-primary shrink-0" />
                      <h4 className="text-sm font-semibold text-foreground">{ann.title}</h4>
                    </div>
                    <span className="text-xs text-muted-foreground shrink-0">{timeAgo(ann.createdAt)}</span>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">{ann.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
