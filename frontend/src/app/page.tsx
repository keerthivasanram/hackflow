'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Zap, ArrowRight, Trophy, Shield, FlaskConical, Code2, Brain, ChevronRight, Sparkles,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { CountUp, RankDelta } from '@/components/common/Counters';
import { cn } from '@/lib/utils';

// ── page ─────────────────────────────────────────────────────────────

export default function Home() {
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">

      {/* ── Navbar ───────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg gradient-electric shadow-card">
              <Zap className="size-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-foreground">HackFlow</span>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {[['#how-it-works', 'How it works'], ['#types', 'Events'], ['#leaderboard', 'Leaderboard']].map(([href, label]) => (
              <a key={href} href={href} className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">{label}</a>
            ))}
            <Link href="/request-organization" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Host event</Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link href="/dashboard" className="flex items-center gap-1.5 rounded-lg btn-electric px-4 py-2 text-sm font-bold">
                Dashboard <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">Sign in</Link>
                <Link href="/register" className="rounded-lg btn-electric px-4 py-2 text-sm font-bold">
                  Enter the arena
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden pb-32 pt-20 sm:pt-24">
        <div className="absolute inset-0 mesh-hero" />
        <div className="absolute inset-0 grid-bg opacity-50" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          {/* LIVE badge */}
          <div className="mb-7 flex justify-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5">
              <span className="size-1.5 rounded-full bg-emerald-500 pulse-live" />
              <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-emerald-700 dark:text-emerald-300">14 events live now</span>
            </span>
          </div>

          <h1 className="mx-auto max-w-5xl text-center text-display text-5xl sm:text-6xl md:text-7xl lg:text-[88px]">
            <span className="block text-foreground">Compete. Solve.</span>
            <span className="block text-gradient-electric">Crown the winner.</span>
          </h1>

          <p className="mx-auto mt-7 max-w-2xl text-center text-base sm:text-lg text-muted-foreground leading-relaxed">
            The competitive arena for hackathons and CTFs. Real-time leaderboards,
            anti-cheat monitoring, and a question bank you can&apos;t outgrow.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href="/register" className="flex items-center gap-2 rounded-xl btn-electric px-7 py-3.5 text-sm font-bold active:scale-95">
              Enter the arena <ArrowRight className="size-4" />
            </Link>
            <Link href="/request-organization" className="flex items-center gap-2 rounded-xl border border-border bg-card px-7 py-3.5 text-sm font-semibold text-foreground hover:border-primary/60 hover:bg-muted transition-all">
              Host an event <ChevronRight className="size-4" />
            </Link>
          </div>

          {/* Hero stat strip */}
          <div className="mx-auto mt-16 grid max-w-4xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { value: 12480, suffix: '+', label: 'Competitors' },
              { value: 312,   suffix: '',  label: 'Live submissions' },
              { value: 48,    suffix: '',  label: 'Active events' },
              { value: 2_400_000, suffix: '', label: 'Total prize $', format: 'money' as const },
            ].map((s, i) => (
              <div
                key={s.label}
                className="rounded-xl border border-border bg-card/70 backdrop-blur p-4 count-rise"
                style={{ animationDelay: `${i * 80}ms` }}
              >
                <p className="text-2xl sm:text-3xl text-display tabular text-foreground">
                  {s.format === 'money' ? <>$<CountUp to={s.value / 1000} suffix="K" /></> : <CountUp to={s.value} suffix={s.suffix} />}
                </p>
                <p className="mt-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── LIVE NOW marquee strip ──────────────────────────────────── */}
      <section className="border-y border-border bg-card/30 py-3 overflow-hidden">
        <div className="flex items-center gap-3 mx-auto max-w-7xl px-4">
          <span className="flex-shrink-0 inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-1">
            <span className="size-1.5 rounded-full bg-emerald-500 pulse-live" />
            <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-300">LIVE</span>
          </span>
          <div className="flex-1 overflow-hidden relative">
            <div className="marquee-track flex w-max gap-8 whitespace-nowrap text-sm text-muted-foreground">
              {[...Array(2)].flatMap((_, dup) => [
                'CyberSec CTF Finals · 142 teams · 03:24 left',
                'AI Innovation Challenge · 89 teams · scoring',
                'Quantum CTF 2026 · 38 teams · just published',
                'GreenTech Sprint · 64 teams · judging',
                'HealthHack 2026 · 112 teams · registration open',
                'CryptoBounty · 27 teams · 7 first-bloods',
              ].map((s, i) => (
                <span key={`${dup}-${i}`} className="flex items-center gap-2">
                  <Sparkles className="size-3 text-primary" />
                  <span className="font-medium text-foreground">{s.split(' · ')[0]}</span>
                  <span>·</span>
                  <span>{s.split(' · ').slice(1).join(' · ')}</span>
                </span>
              )))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Leaderboard-as-marketing ───────────────────────────────── */}
      <section id="leaderboard" className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">// Realtime</span>
              <h2 className="mt-4 text-display text-4xl sm:text-5xl md:text-6xl text-foreground">
                Every submission moves the <span className="text-gradient-electric">leaderboard</span>.
              </h2>
              <p className="mt-5 text-base text-muted-foreground leading-relaxed max-w-xl">
                Flag captures, project scores, judge votes — all push to the live board
                in under a second. First-blood bonuses, point decay, and anti-share
                detection built in.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-4 max-w-md">
                {[
                  ['<1s', 'leaderboard latency'],
                  ['50+', 'concurrent events'],
                  ['12', 'scoring algorithms'],
                  ['24/7', 'monitoring engine'],
                ].map(([k, v]) => (
                  <div key={v} className="rounded-lg border border-border bg-card/50 p-3">
                    <p className="text-display tabular text-2xl text-foreground">{k}</p>
                    <p className="mt-1 text-[10px] font-semibold tracking-wider uppercase text-muted-foreground">{v}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Live leaderboard mock */}
            <div className="rounded-2xl border border-border bg-card shadow-panel overflow-hidden tilt-hover">
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <div className="flex items-center gap-2">
                  <Trophy className="size-4 text-primary" />
                  <p className="text-sm font-bold text-foreground">CyberSec CTF · Final</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5">
                  <span className="size-1.5 rounded-full bg-emerald-500 pulse-live" />
                  <span className="text-[10px] font-bold tracking-wider uppercase text-emerald-700 dark:text-emerald-300">LIVE</span>
                </span>
              </div>
              <div className="divide-y divide-border">
                {[
                  { rank: 1, name: 'Neural Ninjas',  pts: 9320, delta: 120, medal: 'text-amber-500' },
                  { rank: 2, name: 'Code Storm',     pts: 8870, delta: -30, medal: 'text-zinc-400' },
                  { rank: 3, name: 'Pixel Pirates',  pts: 8410, delta: 60,  medal: 'text-amber-700' },
                  { rank: 4, name: 'Shadow Coders',  pts: 7980, delta: 0,   medal: 'text-muted-foreground' },
                  { rank: 5, name: 'Bit Crushers',   pts: 7220, delta: 95,  medal: 'text-muted-foreground' },
                ].map((r) => (
                  <div key={r.rank} className="flex items-center gap-4 px-5 py-3">
                    <span className={cn('w-7 text-display tabular text-lg', r.medal)}>#{r.rank}</span>
                    <p className="flex-1 text-sm font-semibold text-foreground truncate">{r.name}</p>
                    <RankDelta delta={r.delta} />
                    <p className="w-20 text-right text-display tabular text-base text-foreground">{r.pts.toLocaleString()}</p>
                  </div>
                ))}
              </div>
              <div className="border-t border-border bg-muted/40 px-5 py-2.5">
                <p className="text-[10px] font-mono text-muted-foreground">$ updated 0.4s ago · 142 teams competing</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Event types ─────────────────────────────────────────────── */}
      <section id="types" className="border-y border-border bg-muted/30 py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="mx-auto mb-14 max-w-xl text-center">
            <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">// Formats</span>
            <h2 className="mt-4 text-display text-4xl sm:text-5xl text-foreground">Run any competition</h2>
            <p className="mt-4 text-base text-muted-foreground">One platform, four event archetypes — each with its own scoring engine.</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Shield,        title: 'Capture The Flag', desc: 'Dynamic point decay, hints, first-blood bonuses, flag-share anti-cheat.',  accent: 'from-rose-500/20 to-pink-500/10',   iconCls: 'text-rose-500' },
              { icon: Code2,         title: 'Hackathon',         desc: 'Team workspaces, project submissions, judge rubrics, live demos.',        accent: 'from-indigo-500/20 to-violet-500/10', iconCls: 'text-indigo-500' },
              { icon: Brain,         title: 'AI Challenge',      desc: 'Auto-eval against test sets, baseline scoring, model leaderboards.',      accent: 'from-violet-500/20 to-fuchsia-500/10', iconCls: 'text-violet-500' },
              { icon: FlaskConical,  title: 'Code Sprint',       desc: 'Timed coding tasks, sandbox runner, plagiarism + similarity checks.',     accent: 'from-cyan-500/20 to-blue-500/10',     iconCls: 'text-cyan-500' },
            ].map(({ icon: Icon, title, desc, accent, iconCls }) => (
              <div key={title} className="group relative overflow-hidden rounded-2xl border border-border bg-card p-6 tilt-hover">
                <div className={cn('absolute inset-0 bg-gradient-to-br opacity-60 transition-opacity group-hover:opacity-100', accent)} />
                <div className="relative">
                  <div className={cn('mb-5 inline-flex size-11 items-center justify-center rounded-xl border border-border bg-background/80 backdrop-blur', iconCls)}>
                    <Icon className="size-5" />
                  </div>
                  <h3 className="text-lg font-bold text-foreground">{title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-24 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="mx-auto mb-14 max-w-xl text-center">
            <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">// Workflow</span>
            <h2 className="mt-4 text-display text-4xl sm:text-5xl text-foreground">From draft to demo day</h2>
          </div>

          <div className="relative mx-auto max-w-3xl">
            <div className="space-y-5">
              {[
                { step: '01', title: 'Configure the event',         desc: 'Pick a type — CTF, hackathon, AI, code sprint. Set rules, prizes, capacity, judging rubric in 10 steps.' },
                { step: '02', title: 'Publish & fan out',           desc: 'One click pushes the event live. Notifications fan out via toast, email, browser push.' },
                { step: '03', title: 'Participants compete',        desc: 'Optional approval + waitlist. Custom registration forms. Team discovery for solos.' },
                { step: '04', title: 'Score, crown, certify',       desc: 'CTF captures or judge scores feed the live board. Auto-generated certificates with QR verification.' },
              ].map(({ step, title, desc }, i) => (
                <div
                  key={step}
                  className="flex items-start gap-5 rounded-2xl border border-border bg-card p-5 tilt-hover count-rise"
                  style={{ animationDelay: `${i * 80}ms` }}
                >
                  <div className="flex size-12 flex-shrink-0 items-center justify-center rounded-xl gradient-electric text-display text-base font-extrabold text-white glow-electric">
                    {step}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground">{title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground leading-relaxed">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats bar ─────────────────────────────────────────────────── */}
      <section className="border-y border-border bg-muted/30 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-2 gap-8 text-center md:grid-cols-4">
            {[
              { value: 12480, suffix: '+', label: 'Competitors' },
              { value: 540,   suffix: '+', label: 'Events hosted' },
              { value: 2400,  suffix: 'K', label: 'Prize $ distributed', format: 'money' as const },
              { value: 67,    suffix: '+', label: 'Institutions' },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-display tabular text-4xl sm:text-5xl text-gradient-electric">
                  {s.format === 'money' ? <>$<CountUp to={s.value} suffix={s.suffix} /></> : <CountUp to={s.value} suffix={s.suffix} />}
                </p>
                <p className="mt-2 text-[11px] font-semibold tracking-[0.18em] uppercase text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA banner ───────────────────────────────────────────────── */}
      <section className="relative overflow-hidden py-24 sm:py-28">
        <div className="absolute inset-0 mesh-hero opacity-80" />
        <div className="absolute inset-0 grid-bg opacity-50" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card/70 backdrop-blur p-12 sm:p-16 text-center shadow-panel">
            <h2 className="text-display text-4xl sm:text-5xl md:text-6xl text-foreground">
              Ready to <span className="text-gradient-electric">win</span>?
            </h2>
            <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-xl mx-auto leading-relaxed">
              Join 12,000+ competitors and 67 institutions running the next generation of hackathons.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link href="/register" className="rounded-xl btn-electric px-8 py-3.5 text-sm font-bold active:scale-95 flex items-center gap-2">
                Enter the arena <ArrowRight className="size-4" />
              </Link>
              <Link href="/hackathon" className="rounded-xl border border-border bg-card px-8 py-3.5 text-sm font-semibold text-foreground hover:border-primary/60 hover:bg-muted transition-all">
                Browse live events
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer className="border-t border-border bg-card/60 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-md gradient-electric shadow-card">
                <Zap className="size-4 text-white" />
              </div>
              <span className="font-bold text-foreground">HackFlow</span>
            </div>
            <p className="text-[11px] font-mono text-muted-foreground">© 2026 HACKFLOW · BUILT FOR THE ARENA</p>
            <div className="flex gap-6">
              {['Privacy', 'Terms', 'Contact'].map((l) => (
                <a key={l} href="#" className="text-xs font-medium text-muted-foreground hover:text-foreground transition-colors">{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
