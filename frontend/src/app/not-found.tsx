import Link from 'next/link';
import { Compass, Home, Search } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <div className="mb-5 flex size-16 items-center justify-center rounded-2xl border border-border bg-brand-soft text-primary">
        <Compass className="size-8" />
      </div>
      <p className="mono-label-sm text-primary">404</p>
      <h1 className="mt-1 text-xl font-bold text-foreground">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        The page you&apos;re looking for doesn&apos;t exist or may have moved.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all"
        >
          <Home className="size-4" /> Dashboard
        </Link>
        <Link
          href="/hackathon"
          className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
        >
          <Search className="size-4" /> Browse events
        </Link>
      </div>
    </div>
  );
}
