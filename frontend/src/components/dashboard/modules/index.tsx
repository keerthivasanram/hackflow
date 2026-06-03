'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Users, FileText, Activity, Trophy, BarChart3, Calendar, BookOpen, Shield,
  ArrowRight, ArrowUp, ChevronDown, UserPlus, FileCheck, CheckCircle2, Award,
  ClipboardCheck, Clock, Megaphone, Send, Settings2, Circle, Loader2,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { DonutChart } from '@/components/common/DonutChart';
import { CountUp } from '@/components/common/Counters';
import { getMyTeam } from '@/lib/services/team.service';
import { getHackathons } from '@/lib/services/hackathon.service';
import type { Team, Hackathon } from '@/lib/types';

export interface DashboardModule {
  id: string;
  title: string;
  permission?: string;
  anyOf?: string[];
  component: React.ComponentType;
  /** Layout zone — drives placement on the dashboard page. */
  zone: 'stats' | 'main' | 'rail' | 'bottom';
  /** Column span within the main grid (Participation = 2, Judging = 1). */
  mainSpan?: 1 | 2;
}

// ─── Shared primitives ────────────────────────────────────────────

function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('rounded-lg border border-border bg-card shadow-card p-3.5', className)}>
      {children}
    </div>
  );
}

function PanelHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <h3 className="text-[11px] font-semibold tracking-widest uppercase text-muted-foreground">{title}</h3>
      {action}
    </div>
  );
}

function MonthDropdown() {
  return (
    <button className="flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors">
      Month <ChevronDown className="size-2.5" />
    </button>
  );
}

function Trend({ value, suffix = 'vs last 7d', flat }: { value: string; suffix?: string; flat?: boolean }) {
  if (flat) return <p className="mt-1 text-[10px] text-muted-foreground">No change</p>;
  return (
    <p className="mt-1 flex items-center gap-0.5 text-[10px]">
      <ArrowUp className="size-2.5 text-green-600 dark:text-green-400" />
      <span className="font-semibold text-green-600 dark:text-green-400">{value}</span>
      <span className="text-muted-foreground">{suffix}</span>
    </p>
  );
}

// ─── Stat cards row ───────────────────────────────────────────────

const STAT_CARDS = [
  { icon: Users,    to: 147,    prefix: '',  suffix: '',  label: 'Participants',  trend: '12%', cls: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' },
  { icon: FileText, to: 28,     prefix: '',  suffix: '',  label: 'Submissions',   trend: '18%', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
  { icon: Activity, to: 4,      prefix: '',  suffix: '',  label: 'Active Events', trend: '33%', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400' },
  { icon: Trophy,   to: 15000,  prefix: '$', suffix: '',  label: 'Prize Pool',    flat: true,   cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
];

function StatCardsModule() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
      {STAT_CARDS.map(({ icon: Icon, to, prefix, suffix, label, trend, flat, cls }, i) => (
        <Panel key={label} className="count-rise" >
          <div className={cn('inline-flex size-8 items-center justify-center rounded-md', cls)} style={{ animationDelay: `${i * 60}ms` }}>
            <Icon className="size-3.5" />
          </div>
          <p className="mt-3 text-display tabular text-3xl text-foreground leading-none">
            <CountUp to={to} prefix={prefix} suffix={suffix} />
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
          <Trend value={trend ?? ''} flat={flat} />
        </Panel>
      ))}
    </div>
  );
}

// ─── Participation Overview ───────────────────────────────────────

const PARTICIPATION = [
  { icon: Users,     to: 1247, suffix: '',  label: 'Total Users',        trend: '18%', cls: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' },
  { icon: Calendar,  to: 28,   suffix: '',  label: 'Total Events',       trend: '8%',  cls: 'bg-violet-500/10 text-violet-600 dark:text-violet-400' },
  { icon: BarChart3, to: 4,    suffix: '',  label: 'Active Now',         trend: '33%', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
  { icon: Award,     to: 72,   suffix: '%', label: 'Avg. Participation', trend: '10%', cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
];

function ParticipationModule() {
  return (
    <Panel>
      <PanelHeader title="Participation Overview" action={<MonthDropdown />} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {PARTICIPATION.map(({ icon: Icon, to, suffix, label, trend, cls }, i) => (
          <div key={label} className="rounded-md surface-inset border p-2.5 count-rise" style={{ animationDelay: `${i * 60}ms` }}>
            <div className={cn('inline-flex size-7 items-center justify-center rounded', cls)}>
              <Icon className="size-3" />
            </div>
            <p className="mt-2 text-display tabular text-2xl text-foreground leading-none">
              <CountUp to={to} suffix={suffix} />
            </p>
            <p className="text-[10px] text-muted-foreground mt-1">{label}</p>
            <p className="mt-0.5 flex items-center gap-0.5 text-[10px]">
              <ArrowUp className="size-2.5 text-green-600 dark:text-green-400" />
              <span className="font-semibold text-green-600 dark:text-green-400 tabular">{trend}</span>
            </p>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// ─── Judging Progress ─────────────────────────────────────────────

function JudgingProgressModule() {
  return (
    <Panel>
      <PanelHeader title="Judging Progress" />
      <div className="flex items-center gap-4">
        <DonutChart value={33} size={96} stroke={8}>
          <span className="text-lg font-bold text-foreground tabular-nums leading-none">33%</span>
          <span className="mt-0.5 text-[9px] text-muted-foreground uppercase tracking-wider">Done</span>
        </DonutChart>
        <div className="flex-1 space-y-2">
          {[
            { dot: 'bg-emerald-400', value: '12', label: 'Assigned' },
            { dot: 'bg-emerald-400', value: '4',  label: 'Scored' },
            { dot: 'bg-muted-foreground',   value: '8',  label: 'Pending' },
          ].map((row) => (
            <div key={row.label} className="flex items-center gap-2">
              <span className={cn('size-1.5 rounded-full flex-shrink-0', row.dot)} />
              <span className="text-sm font-bold text-foreground tabular-nums w-5 leading-none">{row.value}</span>
              <span className="text-[11px] text-muted-foreground">{row.label}</span>
            </div>
          ))}
        </div>
      </div>
      <Link href="/judge" className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-1.5 text-[11px] font-medium text-primary hover:bg-brand-soft hover:border-primary/30 transition-all">
        View Queue <ArrowRight className="size-3" />
      </Link>
    </Panel>
  );
}

// ─── Institution Overview (right column) ──────────────────────────

const INSTITUTION_ROWS = [
  { icon: Users,     label: 'Total Users',        value: '1,247', trend: '18%' },
  { icon: BookOpen,  label: 'Total Events',        value: '28',    trend: '8%' },
  { icon: BarChart3, label: 'Active This Month',   value: '4',     trend: '33%' },
  { icon: Award,     label: 'Avg. Participation',  value: '72%',   trend: '10%' },
];

function InstitutionOverviewModule() {
  return (
    <Panel>
      <PanelHeader title="Institution Overview" action={<MonthDropdown />} />
      <div className="space-y-2">
        {INSTITUTION_ROWS.map(({ icon: Icon, label, value, trend }) => (
          <div key={label} className="flex items-center gap-2">
            <Icon className="size-3 text-muted-foreground flex-shrink-0" />
            <span className="flex-1 text-[11px] text-muted-foreground truncate">{label}</span>
            <span className="text-[11px] font-semibold text-foreground tabular-nums">{value}</span>
            <span className="flex items-center gap-0.5 text-[10px] font-semibold text-green-600 dark:text-green-400 w-9 justify-end">
              <ArrowUp className="size-2" />{trend}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-3 border-t border-border flex items-center gap-3.5">
        <DonutChart value={72} size={64} stroke={6}>
          <span className="text-sm font-bold text-foreground tabular-nums">72%</span>
        </DonutChart>
        <div>
          <p className="text-[11px] font-semibold text-foreground">Participation Rate</p>
          <p className="mt-0.5 flex items-center gap-1 text-[10px]">
            <ArrowUp className="size-2.5 text-green-600 dark:text-green-400" />
            <span className="font-semibold text-green-600 dark:text-green-400">10%</span>
            <span className="text-muted-foreground">vs last month</span>
          </p>
        </div>
      </div>
    </Panel>
  );
}

// ─── Recent Activity (right column) ───────────────────────────────

const ACTIVITY = [
  { icon: UserPlus,    text: 'Team "Neural Ninjas" registered',    time: '2m',  cls: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' },
  { icon: FileCheck,   text: 'Project "AI Study Buddy" submitted', time: '15m', cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
  { icon: CheckCircle2,text: 'Judging completed for "CodeCraft"',  time: '1h',  cls: 'bg-green-500/10 text-green-600 dark:text-green-400' },
  { icon: Users,       text: 'User "Raghav Verma" joined',         time: '2h',  cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400' },
  { icon: Trophy,      text: 'Leaderboard updated',                time: '3h',  cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
];

function RecentActivityModule() {
  return (
    <Panel>
      <PanelHeader
        title="Recent Activity"
        action={<Link href="/admin" className="flex items-center gap-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors">All <ArrowRight className="size-2.5" /></Link>}
      />
      <div className="space-y-2.5">
        {ACTIVITY.map((a, i) => {
          const Icon = a.icon;
          return (
            <div key={i} className="flex items-start gap-2">
              <div className={cn('flex size-6 items-center justify-center rounded-md flex-shrink-0 mt-px', a.cls)}>
                <Icon className="size-3" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-foreground leading-snug">{a.text}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{a.time} ago</p>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ─── My Events ────────────────────────────────────────────────────

const EVENT_STATUS_CLS: Record<string, string> = {
  ACTIVE: 'text-green-600 dark:text-green-400',
  JUDGING: 'text-amber-600 dark:text-amber-400',
  PUBLISHED: 'text-muted-foreground',
  COMPLETED: 'text-muted-foreground',
};

function MyEventsModule() {
  const [events, setEvents] = useState<Hackathon[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    Promise.all([getHackathons({ status: 'ACTIVE' }), getHackathons({ status: 'PUBLISHED' })])
      .then(([active, published]) => {
        if (!alive) return;
        const merged = [...active.data, ...published.data];
        const unique = merged.filter((h, i, arr) => arr.findIndex((x) => x.id === h.id) === i);
        setEvents(unique.slice(0, 4));
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const isCtf = (h: Hackathon) => `${h.typeKey ?? ''} ${h.type ?? ''}`.toLowerCase().includes('ctf');

  return (
    <Panel>
      <PanelHeader
        title="My Events"
        action={<Link href="/hackathon" className="flex items-center gap-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors">All <ArrowRight className="size-2.5" /></Link>}
      />
      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="size-4 animate-spin text-muted-foreground" /></div>
      ) : events.length === 0 ? (
        <p className="py-6 text-center text-[11px] text-muted-foreground">No active events right now. <Link href="/hackathon" className="text-primary hover:underline">Browse all</Link></p>
      ) : (
        <div className="space-y-1.5">
          {events.map((h) => {
            const ctf = isCtf(h);
            return (
              <Link key={h.id} href={`/hackathon/${h.id}`} className="flex items-center gap-2.5 rounded-md border border-border surface-inset p-2.5 hover:bg-muted transition-all">
                <div className={cn('flex size-7 items-center justify-center rounded flex-shrink-0', ctf ? 'bg-red-500/10 text-red-600 dark:text-red-400' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400')}>
                  {ctf ? <Shield className="size-3.5" /> : <Calendar className="size-3.5" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-semibold text-foreground truncate">{h.title}</p>
                  <p className={cn('text-[10px] font-semibold tracking-wider uppercase mt-0.5', EVENT_STATUS_CLS[h.status] ?? 'text-muted-foreground')}>{h.status}</p>
                </div>
                <ArrowRight className="size-3 text-muted-foreground flex-shrink-0" />
              </Link>
            );
          })}
        </div>
      )}
    </Panel>
  );
}

// ─── My Team ──────────────────────────────────────────────────────

function initials(name: string) {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
}

function MyTeamModule() {
  const [team, setTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    getMyTeam()
      .then((t) => { if (alive) setTeam(t); })
      .catch(() => { if (alive) setTeam(null); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  return (
    <Panel>
      <PanelHeader
        title="My Team"
        action={team ? <Link href="/team" className="text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors">Manage</Link> : undefined}
      />
      {loading ? (
        <div className="flex justify-center py-6"><Loader2 className="size-4 animate-spin text-muted-foreground" /></div>
      ) : !team ? (
        <div className="flex flex-col items-center justify-center py-3 text-center">
          <div className="flex size-8 items-center justify-center rounded-full border border-border surface-inset mb-2">
            <Users className="size-3.5 text-muted-foreground" />
          </div>
          <p className="text-[11px] font-medium text-muted-foreground">You&apos;re not in a team yet</p>
          <Link href="/team" className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md bg-brand py-1.5 text-[11px] font-bold text-white hover:opacity-90 transition-all">
            Create or Join <ArrowRight className="size-3" />
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-2 mb-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">Name</span>
              <span className="text-[11px] font-semibold text-foreground truncate max-w-[140px]">{team.name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">Members</span>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-foreground tabular-nums">{team.members.length}</span>
                <div className="flex -space-x-1.5">
                  {team.members.slice(0, 3).map((m) => (
                    <span key={m.id} className="size-5 rounded-full bg-indigo-500/20 border border-card flex items-center justify-center text-[8px] font-bold text-indigo-600 dark:text-indigo-300">{initials(m.user?.name ?? '')}</span>
                  ))}
                  {team.members.length > 3 && (
                    <span className="size-5 rounded-full bg-muted border border-card flex items-center justify-center text-[8px] font-bold text-muted-foreground">+{team.members.length - 3}</span>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">Submission</span>
              <span className={cn('text-[10px] font-bold tracking-wider uppercase', team.submissionId ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400')}>
                {team.submissionId ? 'Submitted' : 'None'}
              </span>
            </div>
          </div>
          <Link href="/team" className="flex w-full items-center justify-center gap-1.5 rounded-md bg-brand py-1.5 text-[11px] font-bold text-white hover:opacity-90 transition-all">
            Manage Team <ArrowRight className="size-3" />
          </Link>
        </>
      )}
    </Panel>
  );
}

// ─── Mentor Sessions ──────────────────────────────────────────────

function MentorSessionsModule() {
  return (
    <Panel>
      <PanelHeader title="Mentor Sessions" />
      <div className="flex flex-col items-center justify-center py-3 text-center">
        <div className="flex size-8 items-center justify-center rounded-full border border-border surface-inset mb-2">
          <Calendar className="size-3.5 text-muted-foreground" />
        </div>
        <p className="text-[11px] font-medium text-muted-foreground">No upcoming sessions</p>
        <p className="text-[10px] text-muted-foreground mt-0.5 max-w-[160px]">Teams can request mentor sessions.</p>
      </div>
      <button className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-1.5 text-[11px] font-medium text-primary hover:bg-brand-soft hover:border-primary/30 transition-all">
        Request Session <ArrowRight className="size-3" />
      </button>
    </Panel>
  );
}

// ─── Organization Modules ──────────────────────────────────────────

import { getPublicOrgs, joinOrganization, type PublicOrgInfo } from '@/lib/services/org.service';
import { useAuthStore } from '@/store/authStore';
import { Building, ShieldCheck, Check, Search } from 'lucide-react';

export function MyOrganizationModule() {
  const user = useAuthStore((s) => s.user);
  if (!user?.institution) return null;
  const isVerified = user.institution.verified ?? true;

  return (
    <Panel className="glow-cyan border-primary/20">
      <PanelHeader title="My Organization" />
      <div className="flex items-start gap-3 py-2">
        <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 flex-shrink-0">
          <Building className="size-4.5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <h4 className="text-xs font-bold text-foreground truncate">{user.institution.name}</h4>
            {isVerified && <ShieldCheck className="size-3.5 text-emerald-400 flex-shrink-0" />}
          </div>
          <p className="text-[10px] text-muted-foreground mt-0.5 uppercase tracking-wider font-mono">{user.institution.type || 'COLLEGE'}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5 rounded-md bg-emerald-500/5 border border-emerald-500/20 px-2.5 py-1.5 text-[10px] text-emerald-400 font-medium">
        <Check className="size-3 flex-shrink-0" />
        <span>Registered Member (ID: {user.institution.id})</span>
      </div>
    </Panel>
  );
}

export function JoinOrganizationModule() {
  const user = useAuthStore((s) => s.user);
  const [searchQuery, setSearchQuery] = useState('');
  const [results, setResults] = useState<PublicOrgInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [joinLoading, setJoinLoading] = useState<string | null>(null);

  useEffect(() => {
    if (user?.institution) return;
    let active = true;
    setLoading(true);
    getPublicOrgs(searchQuery)
      .then((res) => {
        if (active) setResults(res);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [searchQuery, user?.institution]);

  async function handleJoin(orgId: string) {
    setJoinLoading(orgId);
    try {
      await joinOrganization(orgId);
    } catch (err) {
      console.error(err);
    } finally {
      setJoinLoading(null);
    }
  }

  if (user?.institution) return null;

  return (
    <Panel>
      <PanelHeader title="Join An Organization" />
      <p className="text-[10px] text-muted-foreground mb-3 leading-relaxed">
        Join your college or company to unlock private events, coordinate with your peers, and view custom dashboards.
      </p>
      
      <div className="relative mb-3">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search college or company..."
          className="w-full rounded-md border border-border bg-input pl-8 pr-2.5 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-ring/25"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-4"><Loader2 className="size-4 animate-spin text-muted-foreground" /></div>
      ) : results.length === 0 ? (
        <p className="text-center py-4 text-[10px] text-muted-foreground">No active organizations found.</p>
      ) : (
        <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
          {results.map((org) => (
            <div key={org.id} className="flex items-center justify-between gap-3 rounded-md border border-border p-2 hover:bg-muted transition-colors">
              <div className="flex items-center gap-2 min-w-0">
                <Building className="size-3.5 text-muted-foreground flex-shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <p className="text-[11px] font-semibold text-foreground truncate max-w-[120px]">{org.name}</p>
                    {org.verified && <ShieldCheck className="size-3 text-emerald-400 flex-shrink-0" />}
                  </div>
                  <p className="text-[8px] text-muted-foreground font-mono uppercase tracking-wider">{org.type}</p>
                </div>
              </div>
              <button
                onClick={() => handleJoin(org.id)}
                disabled={joinLoading !== null}
                className="flex items-center gap-1 rounded bg-brand px-2 py-1 text-[9px] font-bold text-white shadow hover:opacity-90 transition-opacity disabled:opacity-50 flex-shrink-0"
              >
                {joinLoading === org.id ? <Loader2 className="size-2.5 animate-spin" /> : <UserPlus className="size-2.5" />}
                Join
              </button>
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

// ─── Staff: Operations stat cards ─────────────────────────────────

const STAFF_STATS = [
  { icon: ClipboardCheck, to: 14, label: 'Pending',     cls: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  { icon: CheckCircle2,   to: 38, label: 'Approved',    cls: 'bg-green-500/10 text-green-600 dark:text-green-400' },
  { icon: Clock,          to: 6,  label: 'Waitlisted',  cls: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
  { icon: Megaphone,      to: 3,  label: 'Announcements', cls: 'bg-purple-500/10 text-purple-600 dark:text-purple-400' },
];

function StaffStatCardsModule() {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {STAFF_STATS.map(({ icon: Icon, to, label, cls }, i) => (
        <Panel key={label} className="count-rise" >
          <div className={cn('inline-flex size-8 items-center justify-center rounded-md', cls)} style={{ animationDelay: `${i * 60}ms` }}>
            <Icon className="size-3.5" />
          </div>
          <p className="mt-3 text-display tabular text-3xl text-foreground leading-none">
            <CountUp to={to} />
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">{label}</p>
        </Panel>
      ))}
    </div>
  );
}

// ─── Staff: Registration queue ────────────────────────────────────

const PENDING_REGS = [
  { name: 'Raghav Verma',  team: 'Neural Ninjas', event: 'AI Innovation Challenge 2025', eventId: 'hack-1', time: '4m ago' },
  { name: 'Lisa Park',     team: '—',             event: 'AI Innovation Challenge 2025', eventId: 'hack-1', time: '22m ago' },
  { name: 'Omar Haddad',   team: 'Code Storm',    event: 'CyberSec CTF 2025',           eventId: 'hack-4', time: '1h ago' },
  { name: 'Mei Tanaka',    team: 'The Hackers',   event: 'CyberSec CTF 2025',           eventId: 'hack-4', time: '2h ago' },
];

function RegistrationQueueModule() {
  return (
    <Panel>
      <PanelHeader
        title="Registrations to Review"
        action={<Link href="/admin/registrations" className="flex items-center gap-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors">Review all <ArrowRight className="size-2.5" /></Link>}
      />
      <div className="divide-y divide-border">
        {PENDING_REGS.map((r, i) => (
          <div key={i} className="flex items-center gap-2.5 py-2 first:pt-0 last:pb-0">
            <div className="flex size-7 items-center justify-center rounded-md bg-amber-500/10 text-amber-600 dark:text-amber-400 flex-shrink-0">
              <UserPlus className="size-3" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[12px] font-medium text-foreground truncate">{r.name} <span className="text-muted-foreground font-normal">· {r.team}</span></p>
              <p className="text-[10px] text-muted-foreground truncate">{r.event} · {r.time}</p>
            </div>
            <Link href={`/hackathon/${r.eventId}/manage/teams`} className="flex-shrink-0 rounded border border-border px-2 py-0.5 text-[10px] font-medium text-primary hover:bg-brand-soft hover:border-primary/30 transition-all">
              Review
            </Link>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// ─── Staff: Quick announcement (rail) ─────────────────────────────

function QuickAnnounceModule() {
  const [text, setText] = useState('');
  const [sent, setSent] = useState(false);

  function post() {
    if (!text.trim()) return;
    setSent(true);
    setText('');
    setTimeout(() => setSent(false), 2500);
  }

  return (
    <Panel>
      <PanelHeader title="Quick Announcement" />
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        placeholder="Post an update to participants…"
        className="w-full resize-none rounded-md border border-border bg-muted/50 px-2.5 py-2 text-[11px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
      />
      <button
        onClick={post}
        disabled={!text.trim()}
        className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-md bg-brand py-1.5 text-[11px] font-bold text-white hover:opacity-90 disabled:opacity-40 transition-all"
      >
        <Send className="size-3" /> Post Announcement
      </button>
      {sent && (
        <p className="mt-1.5 flex items-center justify-center gap-1 text-[10px] text-green-600 dark:text-green-400">
          <CheckCircle2 className="size-3" /> Announcement posted
        </p>
      )}
    </Panel>
  );
}

// ─── Staff/Coordinator: Events I support (bottom) ─────────────────

const SUPPORTED_EVENTS = [
  { title: 'AI Innovation Challenge 2025', id: 'hack-1', status: 'Active · 3 Days Left',    statusCls: 'text-green-600 dark:text-green-400', icon: Calendar },
  { title: 'CyberSec CTF 2025',            id: 'hack-4', status: 'Published · Opens Sep 20', statusCls: 'text-muted-foreground',   icon: Shield },
];

function EventsToSupportModule() {
  return (
    <Panel>
      <PanelHeader
        title="Events I Support"
        action={<Link href="/admin/hackathons" className="flex items-center gap-0.5 text-[10px] font-medium text-muted-foreground hover:text-foreground transition-colors">Manage <ArrowRight className="size-2.5" /></Link>}
      />
      <div className="space-y-1.5">
        {SUPPORTED_EVENTS.map((e) => {
          const Icon = e.icon;
          return (
            <Link key={e.id} href={`/hackathon/${e.id}/manage/teams`} className="flex items-center gap-2.5 rounded-md border border-border surface-inset p-2.5 hover:bg-muted transition-all">
              <div className="flex size-7 items-center justify-center rounded bg-muted text-muted-foreground flex-shrink-0">
                <Icon className="size-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-foreground truncate">{e.title}</p>
                <p className={cn('text-[10px] font-semibold tracking-wider uppercase mt-0.5', e.statusCls)}>{e.status}</p>
              </div>
              <Settings2 className="size-3 text-muted-foreground flex-shrink-0" />
            </Link>
          );
        })}
      </div>
    </Panel>
  );
}

// ─── Staff: Approval snapshot (main, span 1) ──────────────────────

function ApprovalSnapshotModule() {
  const approved = 38, pending = 14, waitlisted = 6;
  const total = approved + pending + waitlisted;
  const pct = Math.round((approved / total) * 100);
  return (
    <Panel>
      <PanelHeader title="Approval Snapshot" />
      <div className="flex items-center gap-4">
        <DonutChart value={pct} size={96} stroke={8}>
          <span className="text-lg font-bold text-foreground tabular-nums leading-none">{pct}%</span>
          <span className="mt-0.5 text-[9px] uppercase tracking-wider text-muted-foreground">OK</span>
        </DonutChart>
        <div className="flex-1 space-y-2">
          {[
            { dot: 'bg-green-500',   value: approved,   label: 'Approved' },
            { dot: 'bg-amber-500',   value: pending,    label: 'Pending' },
            { dot: 'bg-muted-foreground', value: waitlisted, label: 'Waitlisted' },
          ].map((row) => (
            <div key={row.label} className="flex items-center gap-2">
              <span className={cn('size-1.5 rounded-full flex-shrink-0', row.dot)} />
              <span className="w-6 text-sm font-bold text-foreground tabular-nums leading-none">{row.value}</span>
              <span className="text-[11px] text-muted-foreground">{row.label}</span>
            </div>
          ))}
        </div>
      </div>
      <Link href="/admin/registrations" className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-1.5 text-[11px] font-medium text-primary hover:bg-brand-soft hover:border-primary/30 transition-all">
        Registration Queue <ArrowRight className="size-3" />
      </Link>
    </Panel>
  );
}

// ─── Staff: Recent approvals (bottom) ─────────────────────────────

const RECENT_APPROVALS = [
  { name: 'Aisha Khan',   event: 'AI Innovation Challenge', time: '8m ago' },
  { name: 'Diego Santos', event: 'AI Innovation Challenge', time: '35m ago' },
  { name: 'Wei Zhang',    event: 'CyberSec CTF 2025',       time: '1h ago' },
  { name: 'Fatima Noor',  event: 'CyberSec CTF 2025',       time: '2h ago' },
];

function RecentApprovalsModule() {
  return (
    <Panel>
      <PanelHeader title="Recent Approvals" />
      <div className="divide-y divide-border">
        {RECENT_APPROVALS.map((r, i) => (
          <div key={i} className="flex items-center gap-2 py-2 first:pt-0 last:pb-0">
            <div className="flex size-6 items-center justify-center rounded bg-green-500/10 text-green-600 dark:text-green-400 flex-shrink-0">
              <CheckCircle2 className="size-3" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[11px] font-medium text-foreground truncate">{r.name}</p>
              <p className="text-[10px] text-muted-foreground truncate">{r.event} · {r.time}</p>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// ─── Staff: Waitlist watch (bottom) ───────────────────────────────

function WaitlistWatchModule() {
  return (
    <Panel>
      <PanelHeader title="Waitlist Watch" />
      <div className="flex items-center gap-3 mb-3">
        <div className="flex size-8 items-center justify-center rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400 flex-shrink-0">
          <Clock className="size-4" />
        </div>
        <div>
          <p className="text-xl font-bold text-foreground tabular-nums leading-none">6</p>
          <p className="text-[10px] text-muted-foreground mt-1">waiting across 2 events</p>
        </div>
      </div>
      <Link href="/admin/registrations" className="flex w-full items-center justify-center gap-1.5 rounded-md border border-border py-1.5 text-[11px] font-medium text-primary hover:bg-brand-soft hover:border-primary/30 transition-all">
        <ArrowUp className="size-3" /> Promote from Waitlist
      </Link>
    </Panel>
  );
}

// ─── Staff: Daily ops checklist (rail) ────────────────────────────

const CHECKLIST = [
  { label: 'Review pending registrations', done: false },
  { label: 'Post daily announcement',      done: false },
  { label: 'Confirm venue & capacity',     done: true },
  { label: 'Sync with coordinators',       done: true },
];

function OpsChecklistModule() {
  const [items, setItems] = useState(CHECKLIST);
  const done = items.filter((i) => i.done).length;
  return (
    <Panel>
      <PanelHeader
        title="Today's Ops"
        action={<span className="text-[10px] font-semibold tabular-nums text-muted-foreground">{done}/{items.length}</span>}
      />
      <div className="space-y-0.5">
        {items.map((it, i) => (
          <button
            key={i}
            onClick={() => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))}
            className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted transition-colors"
          >
            {it.done
              ? <CheckCircle2 className="size-3.5 flex-shrink-0 text-green-600 dark:text-green-400" />
              : <Circle className="size-3.5 flex-shrink-0 text-muted-foreground/40" />}
            <span className={cn('text-[11px]', it.done ? 'text-muted-foreground line-through' : 'text-foreground')}>{it.label}</span>
          </button>
        ))}
      </div>
    </Panel>
  );
}

// ─── Module registry ──────────────────────────────────────────────

export const DASHBOARD_MODULES: DashboardModule[] = [
  { id: 'stat-cards',           title: 'Stats',                component: StatCardsModule,           anyOf: ['institution:view_analytics', 'event:create'], zone: 'stats' },
  { id: 'staff-stats',          title: 'Ops Stats',            component: StaffStatCardsModule,      anyOf: ['team:approve_registration', 'team:bulk_actions'], zone: 'stats' },
  { id: 'participation',        title: 'Participation',        component: ParticipationModule,       permission: 'institution:view_analytics', zone: 'main', mainSpan: 2 },
  { id: 'registration-queue',   title: 'Registration Queue',   component: RegistrationQueueModule,   permission: 'team:approve_registration', zone: 'main', mainSpan: 2 },
  { id: 'approval-snapshot',    title: 'Approval Snapshot',    component: ApprovalSnapshotModule,    permission: 'team:approve_registration', zone: 'main', mainSpan: 1 },
  { id: 'judging-progress',     title: 'Judging Progress',     component: JudgingProgressModule,     anyOf: ['judge:evaluate', 'judge:assign_others'], zone: 'main', mainSpan: 1 },
{ id: 'institution-overview', title: 'Institution Overview', component: InstitutionOverviewModule, permission: 'institution:view_analytics', zone: 'rail' },
  { id: 'quick-announce',       title: 'Quick Announcement',   component: QuickAnnounceModule,       permission: 'announcement:create', zone: 'rail' },
  { id: 'ops-checklist',        title: "Today's Ops",          component: OpsChecklistModule,        anyOf: ['team:approve_registration', 'announcement:create'], zone: 'rail' },
  { id: 'recent-activity',      title: 'Recent Activity',      component: RecentActivityModule,      anyOf: ['institution:view_analytics', 'platform:view_telemetry'], zone: 'rail' },

  // Participant-facing modules — so a normal user's dashboard isn't empty.
  { id: 'my-events',            title: 'My Events',            component: MyEventsModule,            anyOf: ['event:register', 'team:create', 'team:join'], zone: 'main', mainSpan: 2 },
  { id: 'my-team',              title: 'My Team',              component: MyTeamModule,              anyOf: ['team:create', 'team:join'], zone: 'rail' },
  { id: 'mentor-sessions',      title: 'Mentor Sessions',      component: MentorSessionsModule,      anyOf: ['mentor:request_session', 'team:create'], zone: 'rail' },
  { id: 'my-organization',      title: 'My Organization',      component: MyOrganizationModule,      anyOf: ['event:register', 'team:create'], zone: 'rail' },
  { id: 'join-organization',    title: 'Join An Organization',  component: JoinOrganizationModule,    anyOf: ['event:register', 'team:create'], zone: 'main', mainSpan: 2 },
];
