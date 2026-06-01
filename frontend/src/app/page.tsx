'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  Zap, ArrowRight, Trophy, Users, Star, CheckCircle,
  Calendar, FileText, BarChart3, ChevronRight, Shield, Terminal,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export default function Home() {
  const { isAuthenticated } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">

      {/* ── Navbar ── */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-10">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand shadow-card">
              <Zap className="size-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-foreground">HackFlow</span>
          </Link>

          <nav className="hidden items-center gap-10 md:flex">
            {[['#features', 'Features'], ['#how-it-works', 'Workflow'], ['#roles', 'Roles']].map(([href, label]) => (
              <a key={href} href={href} className="mono-label text-muted-foreground hover:text-primary transition-colors">{label}</a>
            ))}
            <Link href="/request-organization" className="mono-label text-muted-foreground hover:text-primary transition-colors">For Organizations</Link>
          </nav>

          <div className="flex items-center gap-3">
            <ThemeToggle />
            {isAuthenticated ? (
              <Link href="/dashboard" className="flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all">
                Dashboard <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <>
                <Link href="/login" className="mono-label text-muted-foreground hover:text-primary transition-colors">Sign in</Link>
                <Link href="/register" className="rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="relative overflow-hidden pb-32 pt-24">
        <div className="absolute inset-0 grid-bg" />
        <div className="pointer-events-none absolute -left-32 top-10 size-[28rem] rounded-full bg-indigo-500/15 blur-[120px]" />
        <div className="pointer-events-none absolute -right-32 top-1/3 size-[28rem] rounded-full bg-purple-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute bottom-0 left-1/2 size-80 -translate-x-1/2 rounded-full bg-blue-500/10 blur-[100px]" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/5 px-4 py-1.5 mono-label text-primary">
            <span className="size-1.5 rounded-full bg-primary pulse-cyan" />
            The hackathon platform for cybersecurity teams
            <ChevronRight className="size-3" />
          </div>

          <h1 className="mx-auto max-w-4xl text-5xl font-extrabold tracking-tight text-foreground sm:text-6xl md:text-7xl leading-[1.05]">
            Run World-Class<br />
            <span className="text-gradient-cyber">Hackathons & CTFs</span>
          </h1>

          <p className="mx-auto mt-8 max-w-2xl text-lg text-muted-foreground leading-relaxed">
            From <span className="text-primary font-mono">capture-the-flag</span> events to AI competitions —
            organize, judge, and crown winners on a platform built for the modern security community.
          </p>

          <div className="mt-12 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/register" className="flex items-center gap-2 rounded-lg bg-brand px-8 py-3.5 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all active:scale-95">
              Create Your Account <ArrowRight className="size-4" />
            </Link>
            <Link href="/hackathon" className="flex items-center gap-2 rounded-lg border border-border bg-transparent px-8 py-3.5 text-sm font-semibold text-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all">
              Browse Events
            </Link>
          </div>

          {/* Terminal mockup */}
          <div className="mx-auto mt-20 max-w-4xl">
            <div className="rounded-2xl border border-border bg-card overflow-hidden glow-cyan">
              <div className="flex items-center gap-2 border-b border-border surface-inset px-4 py-3">
                <span className="size-3 rounded-full bg-red-500/70" />
                <span className="size-3 rounded-full bg-amber-500/70" />
                <span className="size-3 rounded-full bg-emerald-500/70" />
                <div className="mx-auto flex items-center gap-2 rounded-md border border-border bg-background px-3 py-1">
                  <Terminal className="size-3 text-primary" />
                  <span className="font-mono text-xs text-muted-foreground">app.hackflow.io/dashboard</span>
                </div>
              </div>
              <div className="grid-bg bg-background p-7">
                <div className="mb-5 grid grid-cols-4 gap-3">
                  {[
                    { label: 'TOTAL USERS', value: '1,247', accent: 'text-primary border-primary/30 bg-primary/5' },
                    { label: 'EVENTS', value: '48', accent: 'text-purple-400 border-purple-500/30 bg-purple-500/5' },
                    { label: 'SUBMISSIONS', value: '312', accent: 'text-blue-400 border-blue-500/30 bg-blue-500/5' },
                    { label: 'ACTIVE NOW', value: '3', accent: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/5' },
                  ].map((s) => (
                    <div key={s.label} className={`rounded-lg border p-3 ${s.accent}`}>
                      <p className="mono-label-sm opacity-70">{s.label}</p>
                      <p className="mt-1 text-2xl font-extrabold tabular-nums">{s.value}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-lg border border-border bg-card p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="mono-label text-muted-foreground">Recent Events</p>
                    <span className="mono-label-sm text-primary">VIEW ALL →</span>
                  </div>
                  <div className="space-y-2">
                    {[
                      { name: 'CyberSec CTF 2025', status: 'LIVE', cls: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30' },
                      { name: 'AI Innovation Challenge', status: 'ACTIVE', cls: 'bg-primary/10 text-primary border-primary/30' },
                      { name: 'GreenTech Hackathon', status: 'PUBLISHED', cls: 'bg-blue-500/10 text-blue-300 border-blue-500/30' },
                    ].map((h) => (
                      <div key={h.name} className="flex items-center justify-between py-1">
                        <span className="text-xs text-foreground">{h.name}</span>
                        <span className={`rounded border px-1.5 py-0.5 mono-label-sm ${h.cls}`}>{h.status}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats Bar ── */}
      <section className="border-y border-border bg-muted/30 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-2 gap-8 text-center md:grid-cols-4">
            {[
              { value: '10k+', label: 'Participants' },
              { value: '500+', label: 'Events Hosted' },
              { value: '$2M+', label: 'Prize Money' },
              { value: '50+', label: 'Institutions' },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-gradient-cyber text-4xl font-black tabular-nums sm:text-5xl">{s.value}</p>
                <p className="mt-2 mono-label text-muted-foreground">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="bg-background py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="mx-auto mb-16 max-w-xl text-center">
            <span className="mono-label text-primary">Features</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Everything you need to run great events
            </h2>
            <p className="mt-4 text-base text-muted-foreground">From registration to final leaderboard, HackFlow handles every step.</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Shield,    cls: 'bg-primary/10 text-primary border-primary/20',       title: 'CTF Engine',         desc: 'Dynamic point decay, hint reveals, first-blood bonuses, and flag-share anti-cheat. Built for capture-the-flag.' },
              { icon: Trophy,    cls: 'bg-amber-500/10 text-amber-400 border-amber-500/20',    title: 'Live Leaderboards',  desc: 'Real-time rankings calculated from multi-criteria judge scores or CTF flag captures. Updates push instantly.' },
              { icon: Users,     cls: 'bg-blue-500/10 text-blue-400 border-blue-500/20',       title: 'Team Builder',       desc: 'Form teams with invite links, skill tags, and "open team" discovery. Auto-dissolve incomplete teams.' },
              { icon: Star,      cls: 'bg-purple-500/10 text-purple-400 border-purple-500/20', title: 'Smart Judging',      desc: 'Configurable rubric — define your criteria and weights. Score with feedback, override with audit trail.' },
              { icon: Calendar,  cls: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', title: 'Event Wizard',    desc: '10-step creation flow: type, dates, capacity, prizes, sponsors, rules. Save as draft, publish when ready.' },
              { icon: BarChart3, cls: 'bg-pink-500/10 text-pink-400 border-pink-500/20',       title: 'RBAC + Multi-Tenant', desc: 'Permission-driven roles. Each college gets its own institution. HOD configures who can do what.' },
            ].map(({ icon: Icon, cls, title, desc }) => (
              <div key={title} className="group rounded-2xl border border-border bg-card p-6 card-hover">
                <div className={`mb-5 inline-flex size-12 items-center justify-center rounded-xl border ${cls}`}>
                  <Icon className="size-5" />
                </div>
                <h3 className="mb-2 text-base font-bold text-foreground">{title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How it Works ── */}
      <section id="how-it-works" className="border-y border-border bg-muted/20 py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="mx-auto mb-16 max-w-xl text-center">
            <span className="mono-label text-primary">Workflow</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">From draft to demo day</h2>
          </div>

          <div className="relative mx-auto max-w-3xl">
            <div className="absolute bottom-8 left-6 top-8 hidden w-px bg-gradient-to-b from-indigo-500/40 via-blue-500/40 to-purple-500/40 sm:block" />
            <div className="space-y-6">
              {[
                { step: '01', title: 'Configure the event',         desc: 'Pick an event type — hackathon, CTF, code sprint, pitch comp. Set rules, prizes, capacity, judging rubric.' },
                { step: '02', title: 'Publish & fanout',            desc: 'One click pushes the event live. Notifications fan out to opted-in users via toast, email, and browser push.' },
                { step: '03', title: 'Participants register',       desc: 'Optional approval workflow with waitlist. Custom registration forms. Team discovery for solo entrants.' },
                { step: '04', title: 'Compete, score, celebrate',   desc: 'CTF flag captures or project submissions. Judges score; leaderboard updates in real-time; certificates auto-generate.' },
              ].map(({ step, title, desc }) => (
                <div key={step} className="relative flex items-start gap-6 sm:pl-16">
                  <div className="absolute left-0 hidden size-12 flex-shrink-0 items-center justify-center rounded-full bg-brand text-sm font-bold text-white shadow-card sm:flex">
                    {step}
                  </div>
                  <div className="flex-1 rounded-2xl border border-border bg-card p-6">
                    <span className="mono-label text-primary sm:hidden">{step}</span>
                    <h3 className="mb-1.5 text-base font-bold text-foreground">{title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── For Every Role ── */}
      <section id="roles" className="bg-background py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="mx-auto mb-16 max-w-xl text-center">
            <span className="mono-label text-primary">Built for everyone</span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">One platform, every role</h2>
            <p className="mt-4 text-base text-muted-foreground">Each role gets a tailored experience driven by RBAC permissions — not hardcoded paths.</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {[
              { role: 'Participant', key: 'PARTICIPANT', labelCls: 'text-primary',    barCls: 'bg-primary',    iconCls: 'text-primary',    features: ['Browse & join events', 'Form or join teams', 'Submit projects / solve flags', 'Track leaderboard rank'] },
              { role: 'Organizer',   key: 'COORDINATOR', labelCls: 'text-purple-400',  barCls: 'bg-purple-400',  iconCls: 'text-purple-400',  features: ['Configure events end-to-end', 'Manage prize tiers & sponsors', 'Bulk approve registrations', 'Broadcast announcements'] },
              { role: 'Judge',       key: 'JUDGE',       labelCls: 'text-emerald-400', barCls: 'bg-emerald-400', iconCls: 'text-emerald-400', features: ['Review assigned projects', 'Score with custom rubric', 'Submit written feedback', 'Override with audit trail'] },
            ].map(({ role, key, labelCls, barCls, iconCls, features }) => (
              <div key={role} className="rounded-2xl border border-border bg-card p-6 card-hover">
                <span className={`mono-label ${labelCls}`}>{key}</span>
                <h3 className="mt-2 mb-3 text-xl font-bold text-foreground">{role}</h3>
                <div className={`mb-5 h-0.5 w-12 rounded-full ${barCls}`} />
                <ul className="space-y-2.5">
                  {features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm text-foreground">
                      <CheckCircle className={`size-4 flex-shrink-0 ${iconCls} mt-0.5`} />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section className="relative overflow-hidden py-24">
        <div className="absolute inset-0 grid-bg" />
        <div className="pointer-events-none absolute -top-32 left-1/2 size-[40rem] -translate-x-1/2 rounded-full bg-indigo-500/12 blur-[120px]" />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="relative overflow-hidden rounded-3xl border border-primary/30 bg-card/80 backdrop-blur p-12 sm:p-16 text-center glow-cyan">
            <h2 className="relative text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Ready to run your next <span className="text-gradient-cyber">event</span>?
            </h2>
            <p className="relative mt-4 text-base text-muted-foreground max-w-xl mx-auto">
              Join thousands of organizers, participants, and judges. Built for the cybersecurity community.
            </p>
            <div className="relative mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Link href="/register" className="rounded-lg bg-brand px-8 py-3 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all active:scale-95">
                Get Started Free
              </Link>
              <Link href="/hackathon" className="rounded-lg border border-border px-8 py-3 text-sm font-semibold text-foreground hover:border-primary/50 hover:text-primary hover:bg-primary/5 transition-all">
                Browse Events
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-border bg-card py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-md bg-brand shadow-card">
                <Zap className="size-4 text-white" />
              </div>
              <span className="font-bold text-foreground">HackFlow</span>
            </div>
            <p className="mono-label text-muted-foreground">© 2026 HACKFLOW. BUILT FOR THE COMMUNITY.</p>
            <div className="flex gap-6">
              {['Privacy', 'Terms', 'Contact'].map((l) => (
                <a key={l} href="#" className="mono-label text-muted-foreground hover:text-primary transition-colors">{l}</a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
