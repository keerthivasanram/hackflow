import { Navbar } from './Navbar';

/**
 * BrowseShell — top-nav only, no sidebar. The shell for participants and
 * everyone using the public/browse surface (Browse Events, event detail,
 * My Team, Leaderboards, Profile, Settings, Help). Maximizes horizontal
 * space for event cards, leaderboards, and live data.
 *
 * Org admins/coordinators use AppShell (left sidebar); platform-team uses
 * PlatformShell. Use BrowseShell for everyone else.
 */
export function BrowseShell({
  children,
  wide,
}: {
  children: React.ReactNode;
  /** Remove the max-width cap so the content fills the full viewport (default false → max-w-7xl). */
  wide?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1">
        <div className={wide ? 'w-full px-4 py-6 lg:px-8' : 'mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-10'}>
          {children}
        </div>
      </main>
    </div>
  );
}
