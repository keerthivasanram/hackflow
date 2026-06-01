import Link from 'next/link';
import { Zap, Terminal } from 'lucide-react';
import { ThemeToggle } from '@/components/theme/ThemeToggle';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Left brand panel — dark cyber showcase (intentionally dark in both themes) */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12">
        {/* Layered backgrounds: grid + glow blobs */}
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-indigo-950/40 to-slate-950" />
        <div className="absolute inset-0 grid-bg-dense opacity-50" />
        <div className="pointer-events-none absolute -left-32 top-20 size-96 rounded-full bg-indigo-500/20 blur-[120px]" />
        <div className="pointer-events-none absolute -right-32 bottom-20 size-96 rounded-full bg-violet-500/15 blur-[120px]" />

        <Link href="/" className="relative flex items-center gap-2.5 z-10">
          <div className="flex size-9 items-center justify-center rounded-lg bg-brand glow-cyan">
            <Zap className="size-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight text-foreground">HackFlow</span>
        </Link>

        <div className="relative z-10 max-w-md">
          {/* Terminal block decoration */}
          <div className="mb-8 rounded-xl border border-slate-800 bg-card/80 backdrop-blur p-5 font-mono text-xs">
            <div className="flex items-center gap-1.5 mb-3 pb-3 border-b border-slate-800">
              <span className="size-2.5 rounded-full bg-red-500/70" />
              <span className="size-2.5 rounded-full bg-amber-500/70" />
              <span className="size-2.5 rounded-full bg-emerald-500/70" />
              <Terminal className="size-3 text-slate-500 ml-2" />
              <span className="text-slate-500 text-[10px]">~/hackflow</span>
            </div>
            <div className="space-y-1 text-slate-400">
              <p><span className="text-primary">$</span> hackflow status</p>
              <p className="pl-3 text-emerald-400">✓ Authenticated as INSTITUTION_HOD</p>
              <p className="pl-3 text-emerald-400">✓ 1,247 users · 48 events live</p>
              <p><span className="text-primary">$</span> hackflow events --active</p>
              <p className="pl-3">▸ CyberSec CTF 2025  <span className="text-primary">[LIVE]</span></p>
              <p className="pl-3">▸ AI Innovation Challenge  <span className="text-violet-300">[ACTIVE]</span></p>
              <p><span className="text-primary">$</span> <span className="inline-block w-2 h-3 bg-primary animate-pulse align-middle" /></p>
            </div>
          </div>

          <blockquote className="text-lg font-medium leading-relaxed text-slate-300">
            &ldquo;HackFlow transformed how we run our campus CTF competitions. Registration, judging,
            flag submission — all <span className="text-indigo-300">in one terminal</span>.&rdquo;
          </blockquote>
          <div className="mt-5 flex items-center gap-3">
            <div className="size-10 rounded-full bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-sm font-bold text-indigo-300">SC</div>
            <div>
              <p className="text-sm font-semibold text-foreground">Sarah Chen</p>
              <p className="mono-label-sm text-slate-500">HOD · TechCorp College</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4">
          {[['10k+', 'Participants'], ['500+', 'Events'], ['$2M+', 'Prize Money']].map(([value, label]) => (
            <div key={label}>
              <p className="text-2xl font-extrabold text-gradient-cyber tabular-nums">{value}</p>
              <p className="mt-1 mono-label-sm text-slate-500">{label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right form panel */}
      <div className="flex flex-1 flex-col items-center justify-center bg-background px-6 py-12 lg:px-16 relative">
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="absolute right-4 top-4 z-10"><ThemeToggle /></div>
        <div className="relative w-full max-w-sm">
          {/* Mobile logo */}
          <Link href="/" className="flex items-center gap-2 mb-10 lg:hidden">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand glow-cyan">
              <Zap className="size-4 text-white" />
            </div>
            <span className="font-bold text-foreground">HackFlow</span>
          </Link>
          {children}
        </div>
      </div>
    </div>
  );
}
