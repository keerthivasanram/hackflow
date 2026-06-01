'use client';

import { useState, useEffect } from 'react';
import { Search, SlidersHorizontal } from 'lucide-react';
import { Navbar } from '@/components/layout/Navbar';
import { Footer } from '@/components/layout/Footer';
import { HackathonCard } from '@/components/hackathon/HackathonCard';
import { LoadingState } from '@/components/common/LoadingState';
import { EmptyState } from '@/components/common/EmptyState';
import { getHackathons, getOrgHackathons } from '@/lib/services/hackathon.service';
import { useAuthStore } from '@/store/authStore';
import type { Hackathon, HackathonStatus } from '@/lib/types';
import { Calendar } from 'lucide-react';

const STATUS_FILTERS: { label: string; value: string }[] = [
  { label: 'All', value: 'ALL' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Upcoming', value: 'PUBLISHED' },
  { label: 'Judging', value: 'JUDGING' },
  { label: 'Completed', value: 'COMPLETED' },
];

export default function HackathonsPage() {
  const [hackathons, setHackathons] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const { user } = useAuthStore();

  // Seed the search box from a ?search= query param (e.g. from the topbar search).
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('search');
    if (q) setSearch(q);
  }, []);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const institutionId = user?.institution?.id;
        const [publicResult, orgEvents] = await Promise.all([
          getHackathons({ status, search }),
          institutionId ? getOrgHackathons(institutionId) : Promise.resolve([] as Hackathon[]),
        ]);

        // Filter org events client-side to match status/search
        let filteredOrg = orgEvents;
        if (status !== 'ALL') filteredOrg = filteredOrg.filter((h) => h.status === status);
        if (search) {
          const q = search.toLowerCase();
          filteredOrg = filteredOrg.filter(
            (h) => h.title.toLowerCase().includes(q) || (h.theme ?? '').toLowerCase().includes(q),
          );
        }

        // Merge public + org events, dedup by id (public takes precedence)
        const publicIds = new Set(publicResult.data.map((h) => h.id));
        const merged = [...publicResult.data, ...filteredOrg.filter((h) => !publicIds.has(h.id))];
        setHackathons(merged);
      } finally {
        setLoading(false);
      }
    }
    const timer = setTimeout(load, 300);
    return () => clearTimeout(timer);
  }, [search, status, user?.institution?.id]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
          {/* Hero banner */}
          <div className="relative mb-10 overflow-hidden rounded-2xl border border-primary/30 bg-card p-10 sm:p-12 glow-cyan">
            <div className="absolute inset-0 grid-bg pointer-events-none" />
            <div className="pointer-events-none absolute -right-32 -top-32 size-64 rounded-full bg-indigo-500/15 blur-[100px]" />
            <div className="pointer-events-none absolute -left-32 -bottom-32 size-64 rounded-full bg-violet-500/15 blur-[100px]" />
            <div className="relative">
              <p className="mono-label-sm text-primary mb-3">// DISCOVER</p>
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">Browse Events</h1>
              <p className="mt-2 text-base text-muted-foreground max-w-xl">Hackathons, CTFs, code sprints, and pitch competitions — find your next challenge.</p>
            </div>
          </div>

          {/* Filters */}
          <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events..."
                className="w-full rounded-lg border border-border bg-input pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {STATUS_FILTERS.map((f) => (
                <button
                  key={f.value}
                  onClick={() => setStatus(f.value)}
                  className={`mono-label-sm rounded-md border px-3 py-1.5 transition-all ${status === f.value ? 'border-primary/50 bg-brand-soft text-primary' : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground'}`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Grid */}
          {loading ? (
            <LoadingState variant="grid" count={6} />
          ) : hackathons.length === 0 ? (
            <EmptyState
              icon={Calendar}
              title="No hackathons found"
              description="Try adjusting your search or filters to find what you're looking for."
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {hackathons.map((h) => (
                <HackathonCard key={h.id} hackathon={h} />
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
