import Link from 'next/link';
import { Zap } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-border bg-card mt-auto">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-10">
        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-md bg-brand glow-cyan">
              <Zap className="size-4 text-white" />
            </div>
            <span className="text-sm font-bold text-foreground tracking-tight">HackFlow</span>
          </div>
          <nav className="flex gap-6">
            <Link href="/hackathon" className="mono-label text-muted-foreground hover:text-primary transition-colors">Browse</Link>
            <Link href="/support" className="mono-label text-muted-foreground hover:text-primary transition-colors">Support</Link>
            <Link href="/leaderboard" className="mono-label text-muted-foreground hover:text-primary transition-colors">Rankings</Link>
          </nav>
          <p className="mono-label-sm text-muted-foreground">© {new Date().getFullYear()} HACKFLOW</p>
        </div>
      </div>
    </footer>
  );
}
