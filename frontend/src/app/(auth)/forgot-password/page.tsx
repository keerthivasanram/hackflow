'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Loader2, MailCheck } from 'lucide-react';
import { requestPasswordReset } from '@/lib/services/auth.service';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await requestPasswordReset(email.toLowerCase());
      // In dev the backend returns a reset token so the flow is testable without email.
      setDevToken((res as { resetToken?: string }).resetToken ?? null);
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div>
        <div className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-brand-soft text-primary">
          <MailCheck className="size-6" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Check your email</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          If an account exists for <span className="font-medium text-foreground">{email}</span>, a password reset link is on its way.
        </p>
        {devToken && (
          <Link
            href={`/reset-password?token=${devToken}`}
            className="mt-4 inline-block rounded-lg border border-border px-4 py-2 text-sm font-medium text-primary hover:bg-muted transition-colors"
          >
            Dev: reset now →
          </Link>
        )}
        <p className="mt-8 text-center text-sm text-muted-foreground">
          <Link href="/login" className="font-semibold text-primary hover:text-primary/80 transition-colors">Back to sign in</Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <span className="mono-label text-primary">Recover</span>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-foreground">Forgot password</h1>
      <p className="mt-2 text-sm text-muted-foreground">Enter your email and we&apos;ll send a reset link.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5">
        <div>
          <label className="block mono-label text-muted-foreground mb-2">Email</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-border bg-input px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors"
            placeholder="you@example.com"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !email}
          className="w-full rounded-lg bg-brand py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading && <Loader2 className="size-4 animate-spin" />}
          Send reset link
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-muted-foreground">
        <Link href="/login" className="font-semibold text-primary hover:text-primary/80 transition-colors">Back to sign in</Link>
      </p>
    </div>
  );
}
