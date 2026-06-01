'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Menu, X } from 'lucide-react';
import { PlatformSidebar } from './PlatformSidebar';
import { PlatformTopbar } from './PlatformTopbar';

/**
 * Command-center shell for the platform-owner area. Dense, dark, operational —
 * deliberately distinct from the org AppShell.
 */
export function PlatformShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 flex-shrink-0 lg:block">
        <PlatformSidebar />
      </aside>

      {/* Mobile drawer */}
      <Dialog.Root open={mobileOpen} onOpenChange={setMobileOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 lg:hidden" />
          <Dialog.Content className="fixed left-0 top-0 z-50 h-full w-60 lg:hidden focus:outline-none">
            <Dialog.Title className="sr-only">Platform navigation</Dialog.Title>
            <Dialog.Description className="sr-only">Platform control center navigation</Dialog.Description>
            <PlatformSidebar onNavClick={() => setMobileOpen(false)} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      <div className="flex flex-1 flex-col overflow-hidden">
        <div className="flex items-center">
          <button onClick={() => setMobileOpen(true)} className="flex h-16 items-center px-4 text-slate-400 lg:hidden" aria-label="Open navigation">
            <Menu className="size-5" />
          </button>
          <div className="flex-1"><PlatformTopbar /></div>
        </div>

        <main className="flex-1 overflow-y-auto grid-bg">
          <div className="mx-auto max-w-[1500px] px-4 py-5 sm:px-6 lg:px-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
