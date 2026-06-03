import Link from 'next/link';
import { Zap } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { MobileNav } from './MobileNav';

interface AppShellProps {
  children: React.ReactNode;
  /** Remove max-width cap so content fills the full available area (dashboard). */
  wide?: boolean;
}

export function AppShell({ children, wide }: AppShellProps) {
  return (
    <div className="flex h-screen overflow-hidden bg-transparent">
      {/* Desktop Sidebar */}
      <aside className="hidden w-56 flex-shrink-0 flex-col border-r app-sidebar lg:flex">
        <div className="flex h-16 items-center px-5 border-b border-border flex-shrink-0">
          <Link href="/dashboard" className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-lg gradient-electric shadow-card">
              <Zap className="size-4 text-white" />
            </div>
            <span className="text-base font-bold tracking-tight text-foreground">HackFlow</span>
          </Link>
        </div>
        <div className="flex-1 min-h-0">
          <Sidebar />
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Topbar with mobile nav trigger */}
        <div className="flex items-center border-b app-header">
          <div className="flex h-16 items-center px-4 lg:hidden">
            <MobileNav />
          </div>
          <div className="flex-1">
            <Topbar />
          </div>
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto bg-transparent">
          <div className={wide ? 'w-full px-4 py-5 lg:px-5' : 'mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:px-8'}>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
