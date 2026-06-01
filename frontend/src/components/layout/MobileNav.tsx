'use client';

import { useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Menu, X, Zap } from 'lucide-react';
import { Sidebar } from './Sidebar';

export function MobileNav() {
  const [open, setOpen] = useState(false);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button
          className="flex size-9 items-center justify-center rounded-lg lg:hidden hover:bg-muted transition-colors"
          aria-label="Open navigation"
        >
          <Menu className="size-5" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content className="fixed left-0 top-0 z-50 flex h-full w-64 flex-col app-sidebar shadow-xl focus:outline-none">
          <Dialog.Title className="sr-only">Navigation menu</Dialog.Title>
          <Dialog.Description className="sr-only">Main navigation links for HackFlow</Dialog.Description>
          <div className="flex h-16 flex-shrink-0 items-center justify-between border-b border-border px-5">
            <div className="flex items-center gap-2.5 font-bold">
              <div className="flex size-7 items-center justify-center rounded-md bg-brand glow-cyan">
                <Zap className="size-4 text-white" />
              </div>
              <span className="text-base tracking-tight">HackFlow</span>
            </div>
            <Dialog.Close asChild>
              <button className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
                <X className="size-5" />
              </button>
            </Dialog.Close>
          </div>
          <div className="flex-1 min-h-0">
            <Sidebar onNavClick={() => setOpen(false)} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
