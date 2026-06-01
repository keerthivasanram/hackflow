'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { login as loginService } from '@/lib/services/auth.service';
import { useAuthStore } from '@/store/authStore';

/**
 * Dedicated platform-team sign-in. Separate from the public /login surface and
 * intentionally unlinked from the marketing site. It only admits accounts that
 * carry a platform:* grant (SUPER_ADMIN and other PLATFORM_* roles); anyone else
 * is rejected here and never gets a session through this door.
 *
 * Note: this is surface separation, not the security boundary — every /platform
 * API route is independently protected server-side by `protect` + `authorize`.
 */
export default function PlatformLoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((s) => s.setAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const { user, token } = await loginService({ email, password });
      const isPlatform =
        user.roleRef?.key === 'SUPER_ADMIN' ||
        (user.permissions ?? []).some((p) => p.startsWith('platform:'));
      if (!isPlatform) {
        setError('This account does not have platform access.');
        return;
      }
      setAuth(user, token);
      router.replace('/platform');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-6">
      <div className="absolute inset-0 grid-bg opacity-50" />
      <div className="pointer-events-none absolute -left-32 top-10 size-96 rounded-full bg-indigo-500/15 blur-[130px]" />
      <div className="pointer-events-none absolute -right-32 bottom-0 size-96 rounded-full bg-violet-500/15 blur-[130px]" />

      <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-xl shadow-2xl shadow-black/50">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-4 flex size-12 items-center justify-center rounded-xl border border-indigo-400/30 bg-indigo-500/15 text-indigo-300 ring-4 ring-indigo-500/10">
            <ShieldCheck className="size-6" />
          </div>
          <span className="mono-label-sm text-indigo-300">// RESTRICTED · PLATFORM TEAM</span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-white">Command Center</h1>
          <p className="mt-1.5 text-sm text-slate-400">Sign in with your platform credentials.</p>
        </div>

        <form onSubmit={onSubmit} className="space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
              <Lock className="mt-0.5 size-4 flex-shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="mb-2 block mono-label-sm text-slate-400">Email</label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition-colors"
              placeholder="you@hackflow.com"
              required
            />
          </div>

          <div>
            <label className="mb-2 block mono-label-sm text-slate-400">Password</label>
            <div className="relative">
              <input
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/[0.04] px-3.5 py-2.5 pr-10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition-colors"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-indigo-300 transition-colors"
                tabIndex={-1}
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-900/40 hover:opacity-90 disabled:opacity-50 transition-all"
          >
            {loading && <Loader2 className="size-4 animate-spin" />}
            Enter Command Center
          </button>
        </form>

        <p className="mt-6 text-center text-[11px] text-slate-500">
          Authorized personnel only. Activity is logged.
        </p>
      </div>
    </div>
  );
}
