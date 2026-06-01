'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Zap, Loader2, CheckCircle2, ArrowLeft } from 'lucide-react';
import { submitOrganizationRequest } from '@/lib/services/org.service';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { toast } from '@/store/toastStore';
import type { InstitutionType } from '@/lib/types';

const INPUT = 'w-full rounded-lg border border-border bg-input px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors';

export default function RequestOrganizationPage() {
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({
    orgName: '', orgType: 'COLLEGE' as InstitutionType, contactName: '',
    contactEmail: '', website: '', expectedUsers: '', message: '',
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await submitOrganizationRequest({
        orgName: form.orgName,
        orgType: form.orgType,
        contactName: form.contactName,
        contactEmail: form.contactEmail,
        website: form.website || undefined,
        expectedUsers: form.expectedUsers ? Number(form.expectedUsers) : undefined,
        message: form.message || undefined,
      });
      setDone(true);
    } catch (e) {
      toast.error('Could not submit request', e instanceof Error ? e.message : undefined);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-background grid-bg relative">
      <div className="pointer-events-none absolute -left-32 top-10 size-96 rounded-full bg-indigo-500/12 blur-[120px]" />
      <div className="absolute right-4 top-4 z-10"><ThemeToggle /></div>
      <div className="relative mx-auto max-w-xl px-6 py-12">
        <Link href="/" className="mb-8 inline-flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-lg bg-brand glow-cyan"><Zap className="size-4 text-white" /></div>
          <span className="font-bold tracking-tight text-foreground">HackFlow</span>
        </Link>

        {done ? (
          <div className="rounded-2xl border border-primary/30 hero-surface p-8 text-center shadow-panel">
            <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-full bg-brand-soft text-primary">
              <CheckCircle2 className="size-7" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Request received</h1>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Thanks, {form.contactName.split(' ')[0] || 'there'}! Our team will review {form.orgName}&apos;s request and email{' '}
              <span className="text-primary">{form.contactEmail}</span> with next steps. On approval you&apos;ll get a link to set up your organization.
            </p>
            <Link href="/" className="mt-6 inline-flex items-center gap-1.5 mono-label-sm text-primary hover:text-primary/80">
              <ArrowLeft className="size-3.5" /> BACK HOME
            </Link>
          </div>
        ) : (
          <>
            <p className="mono-label-sm text-primary mb-2">// FOR ORGANIZATIONS</p>
            <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Request an organization account</h1>
            <p className="mt-2 text-sm text-muted-foreground">Tell us about your college, university, or company. We review every request and set you up as the organization admin.</p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-4 rounded-2xl border border-border hero-surface p-6 shadow-card">
              <div>
                <label className="block mono-label-sm text-muted-foreground mb-2">Organization Name</label>
                <input value={form.orgName} onChange={(e) => setForm((f) => ({ ...f, orgName: e.target.value }))} className={INPUT} placeholder="Stanford Cyber Club" required />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block mono-label-sm text-muted-foreground mb-2">Type</label>
                  <select value={form.orgType} onChange={(e) => setForm((f) => ({ ...f, orgType: e.target.value as InstitutionType }))} className={INPUT}>
                    <option value="COLLEGE">College</option>
                    <option value="UNIVERSITY">University</option>
                    <option value="COMPANY">Company</option>
                    <option value="COMMUNITY">Community</option>
                  </select>
                </div>
                <div>
                  <label className="block mono-label-sm text-muted-foreground mb-2">Expected Members</label>
                  <input type="number" min={1} value={form.expectedUsers} onChange={(e) => setForm((f) => ({ ...f, expectedUsers: e.target.value }))} className={INPUT} placeholder="300" />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block mono-label-sm text-muted-foreground mb-2">Your Name</label>
                  <input value={form.contactName} onChange={(e) => setForm((f) => ({ ...f, contactName: e.target.value }))} className={INPUT} placeholder="Priya Sharma" required />
                </div>
                <div>
                  <label className="block mono-label-sm text-muted-foreground mb-2">Admin Email</label>
                  <input type="email" value={form.contactEmail} onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))} className={INPUT} placeholder="you@org.edu" required />
                </div>
              </div>
              <div>
                <label className="block mono-label-sm text-muted-foreground mb-2">Website (optional)</label>
                <input type="url" value={form.website} onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))} className={INPUT} placeholder="https://org.edu" />
              </div>
              <div>
                <label className="block mono-label-sm text-muted-foreground mb-2">Tell us more</label>
                <textarea value={form.message} onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))} rows={3} className={`${INPUT} resize-none`} placeholder="What events do you plan to run?" />
              </div>
              <button type="submit" disabled={submitting || !form.orgName || !form.contactEmail}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all">
                {submitting && <Loader2 className="size-4 animate-spin" />} Submit Request
              </button>
              <p className="text-center text-xs text-muted-foreground">
                Already have an account? <Link href="/login" className="text-primary hover:text-primary/80">Sign in</Link>
              </p>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
