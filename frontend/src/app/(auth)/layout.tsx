import Link from 'next/link';
import { Zap, Trophy, ArrowUp, ArrowDown, Shield, Code2, Brain, FlaskConical } from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* ── Left "competition pulse" panel — intentionally dark in both themes ── */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12">
        {/* Layered background: deep gradient + mesh blobs + grid */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-indigo-950/50 to-slate-950" />
        <div className="absolute inset-0 mesh-hero opacity-80" />
        <div className="absolute inset-0 grid-bg-dense opacity-40" />

        {/* Top: logo + tagline */}
        <Link href="/" className="relative z-10 flex items-center gap-3">
          <div className="flex size-9 items-center justify-center rounded-lg gradient-electric shadow-card">
            <Zap className="size-5 text-white" />
          </div>
          <div className="leading-tight">
            <span className="text-xl font-bold tracking-tight text-white">HackFlow</span>
            <span className="ml-2 inline-block rounded-md border border-white/15 bg-white/5 px-1.5 py-0.5 text-[9px] font-bold tracking-[0.18em] uppercase text-indigo-200">Arena</span>
          </div>
        </Link>

        {/* Middle: headline + live leaderboard preview */}
        <div className="relative z-10 max-w-md">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 mb-5">
            <span className="size-1.5 rounded-full bg-emerald-500 pulse-live" />
            <span className="text-[10px] font-bold tracking-[0.18em] uppercase text-emerald-300">LIVE · 142 teams</span>
          </span>

          <h2 className="text-display text-4xl text-white leading-[1.05]">
            Every flag<br />
            moves the <span className="text-gradient-electric">board</span>.
          </h2>

          {/* Mini live leaderboard */}
          <div className="mt-7 rounded-xl border border-white/10 bg-white/[0.04] backdrop-blur overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Trophy className="size-3.5 text-indigo-300" />
                <p className="text-xs font-bold text-white">CyberSec CTF · Final</p>
              </div>
              <span className="text-[9px] font-mono text-slate-400">updated 0.4s</span>
            </div>
            <div className="divide-y divide-white/5">
              {[
                { rank: 1, name: 'Neural Ninjas',  pts: 9320, delta: 120, medal: 'text-amber-400' },
                { rank: 2, name: 'Code Storm',     pts: 8870, delta: -30, medal: 'text-zinc-300' },
                { rank: 3, name: 'Pixel Pirates',  pts: 8410, delta: 60,  medal: 'text-amber-600' },
                { rank: 4, name: 'Shadow Coders',  pts: 7980, delta: 0,   medal: 'text-slate-500' },
              ].map((r, i) => (
                <div
                  key={r.rank}
                  className="flex items-center gap-3 px-4 py-2 count-rise"
                  style={{ animationDelay: `${i * 90}ms` }}
                >
                  <span className={`w-5 text-display tabular text-sm ${r.medal}`}>#{r.rank}</span>
                  <p className="flex-1 text-xs font-semibold text-white truncate">{r.name}</p>
                  <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold tabular ${r.delta > 0 ? 'text-emerald-400' : r.delta < 0 ? 'text-red-400' : 'text-slate-500'}`}>
                    {r.delta > 0 && <ArrowUp className="size-2.5" />}
                    {r.delta < 0 && <ArrowDown className="size-2.5" />}
                    {r.delta === 0 ? '—' : (r.delta > 0 ? '+' : '') + r.delta}
                  </span>
                  <span className="w-14 text-right text-display tabular text-xs text-white">{r.pts.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>

          {/* What you can host — chip strip */}
          <div className="mt-6 flex flex-wrap gap-1.5">
            {[
              { icon: Shield,       label: 'CTF',         iconCls: 'text-rose-300'   },
              { icon: Code2,        label: 'Hackathon',   iconCls: 'text-indigo-300' },
              { icon: Brain,        label: 'AI Challenge',iconCls: 'text-violet-300' },
              { icon: FlaskConical, label: 'Code Sprint', iconCls: 'text-cyan-300'   },
            ].map(({ icon: Icon, label, iconCls }) => (
              <span key={label} className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-200">
                <Icon className={`size-3 ${iconCls}`} /> {label}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom: 3 huge stats */}
        <div className="relative z-10 grid grid-cols-3 gap-6">
          {[
            ['12,480+', 'Competitors'],
            ['540+',    'Events hosted'],
            ['$2.4M',   'In prize pools'],
          ].map(([value, label], i) => (
            <div key={label} className="count-rise" style={{ animationDelay: `${i * 100}ms` }}>
              <p className="text-display tabular text-3xl text-gradient-electric">{value}</p>
              <p className="mt-1 text-[10px] font-semibold tracking-[0.18em] uppercase text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right form panel ──────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-12 lg:px-16 relative">
        <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />
        <div className="absolute right-4 top-4 z-10"><ThemeToggle /></div>
        <div className="relative w-full max-w-sm">
          {/* Mobile logo (lg-hidden) */}
          <Link href="/" className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="flex size-8 items-center justify-center rounded-lg gradient-electric shadow-card">
              <Zap className="size-4 text-white" />
            </div>
            <span className="font-bold text-foreground">HackFlow</span>
            <span className="ml-1 inline-block rounded border border-border bg-card px-1 py-px text-[9px] font-bold tracking-[0.18em] uppercase text-primary">Arena</span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
