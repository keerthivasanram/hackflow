'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Zap, Loader2, ShieldCheck, AlertCircle, CheckCircle2, XCircle,
  Eye, EyeOff, Check,
} from 'lucide-react';
import { getInvitation, acceptInvitation, checkUsernameAvailable } from '@/lib/services/invitation.service';
import { useAuthStore } from '@/store/authStore';
import type { Invitation } from '@/lib/types';

// ─── Shared input style ────────────────────────────────────────────
const INPUT =
  'w-full rounded-lg border border-border bg-input px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors';

// ─── Password strength helpers ─────────────────────────────────────
function passwordStrength(pw: string): 0 | 1 | 2 | 3 | 4 {
  if (!pw) return 0;
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw)) s++;
  if (/[0-9]/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s as 0 | 1 | 2 | 3 | 4;
}
const STRENGTH_LABEL = ['', 'Weak', 'Fair', 'Good', 'Strong'] as const;
const STRENGTH_BAR_COLOR = ['', 'bg-red-500', 'bg-amber-400', 'bg-blue-400', 'bg-primary'] as const;
const STRENGTH_TEXT_COLOR = ['', 'text-red-400', 'text-amber-400', 'text-blue-400', 'text-primary'] as const;

// ─── Step indicator ────────────────────────────────────────────────
const STEP_LABELS = ['Profile', 'Security', 'Done'] as const;

function StepIndicator({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex items-center gap-1.5 mb-6">
      {STEP_LABELS.map((label, i) => {
        const n = (i + 1) as 1 | 2 | 3;
        const done = step > n;
        const active = step === n;
        return (
          <div key={label} className="flex items-center gap-1.5">
            <div
              className={`flex size-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
                done
                  ? 'bg-brand text-white'
                  : active
                  ? 'border border-primary bg-primary/10 text-primary'
                  : 'border border-border bg-muted text-muted-foreground'
              }`}
            >
              {done ? <Check className="size-3" /> : n}
            </div>
            <span
              className={`text-[11px] font-medium ${
                active ? 'text-foreground' : done ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              {label}
            </span>
            {i < STEP_LABELS.length - 1 && (
              <div className={`h-px w-5 mx-0.5 transition-colors ${step > n ? 'bg-primary' : 'bg-border'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ─── Main inner component (needs useSearchParams, wrapped in Suspense) ────
function AcceptInner() {
  const router = useRouter();
  const params = useSearchParams();
  const token = params.get('token') ?? '';
  const setAuth = useAuthStore((s) => s.setAuth);
  const user = useAuthStore((s) => s.user);

  const [invite, setInvite] = useState<Invitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 — Profile
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  // Step 2 — Security
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Step 3 — Success countdown
  const [countdown, setCountdown] = useState(3);

  // Load invitation on mount
  useEffect(() => {
    if (!token) { setLoading(false); return; }
    getInvitation(token).then(setInvite).finally(() => setLoading(false));
  }, [token]);

  // Debounced username availability check
  useEffect(() => {
    if (username.length < 3) { setUsernameStatus('idle'); return; }
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      try {
        const avail = await checkUsernameAvailable(username);
        setUsernameStatus(avail ? 'available' : 'taken');
      } catch {
        setUsernameStatus('idle');
      }
    }, 600);
    return () => clearTimeout(t);
  }, [username]);

  // Step 3 — countdown redirect
  useEffect(() => {
    if (step !== 3) return;
    if (countdown <= 0) {
      const ADMIN_PERMISSIONS = [
        'institution:manage_users',
        'institution:assign_roles',
        'institution:view_analytics',
        'event:edit_any',
        'event:view_drafts',
        'submission:lock',
        'judge:assign_others',
        'announcement:broadcast_institution',
        'team:approve_registration',
        'team:bulk_actions'
      ];
      const hasAdmin = user?.permissions?.some((p) => ADMIN_PERMISSIONS.includes(p)) || invite?.kind === 'ORG_ADMIN';
      router.push(hasAdmin ? '/admin' : '/dashboard');
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, countdown, router, invite?.kind, user?.permissions]);

  async function handleCreateAccount() {
    setSubmitting(true);
    setError('');
    try {
      const { user, token: jwt } = await acceptInvitation(token, { name, username, password });
      setAuth(user, jwt);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Loading ──────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── Invalid / expired invite ─────────────────────────────────────
  if (!invite || invite.status !== 'PENDING') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="max-w-sm rounded-2xl border border-border bg-card p-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
            <AlertCircle className="size-6" />
          </div>
          <h1 className="text-lg font-bold text-foreground">Invitation invalid</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This invitation link is invalid, expired, or already used.
          </p>
          <Link href="/login" className="mt-5 inline-block mono-label-sm text-primary hover:text-primary">
            GO TO SIGN IN
          </Link>
        </div>
      </div>
    );
  }

  const ADMIN_PERMISSIONS = [
    'institution:manage_users',
    'institution:assign_roles',
    'institution:view_analytics',
    'event:edit_any',
    'event:view_drafts',
    'submission:lock',
    'judge:assign_others',
    'announcement:broadcast_institution',
    'team:approve_registration',
    'team:bulk_actions'
  ];
  const isAdmin = invite.kind === 'ORG_ADMIN' || user?.permissions?.some(p => ADMIN_PERMISSIONS.includes(p));
  const strength = passwordStrength(password);
  const passwordsMatch = password.length >= 8 && confirm === password;
  const step1Valid = name.trim().length > 0 && username.length >= 3 && usernameStatus === 'available';
  const step2Valid = passwordsMatch && !submitting;

  return (
    <div className="min-h-screen bg-background flex">
      {/* ── Left panel (desktop) ───────────────────────────────────── */}
      <div className="hidden lg:flex lg:w-[42%] flex-col justify-between p-10 grid-bg relative overflow-hidden border-r border-border">
        {/* Glow blobs */}
        <div className="pointer-events-none absolute -left-24 top-16 size-80 rounded-full bg-primary/20 blur-[110px]" />
        <div className="pointer-events-none absolute -right-20 bottom-16 size-64 rounded-full bg-primary/10 blur-[90px]" />

        {/* Top content */}
        <div className="relative z-10">
          {/* Shield icon */}
          <div className="mb-6 flex size-16 items-center justify-center rounded-2xl border border-primary/30 bg-primary/10 text-primary ring-4 ring-primary/10">
            <ShieldCheck className="size-8" />
          </div>

          <p className="mono-label-sm text-primary mb-2">
            {isAdmin ? '// ADMIN INVITATION' : '// ROLE ASSIGNMENT'}
          </p>
          <h2 className="text-3xl font-extrabold tracking-tight text-foreground leading-tight mb-3">
            {invite.institutionName ?? 'Your Organization'}
          </h2>

          {invite.roleName && (
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5">
              <div className="size-1.5 rounded-full bg-primary pulse-emerald" />
              <span className="mono-label-sm text-primary">{invite.roleName}</span>
            </div>
          )}

          {invite.invitedByName && (
            <p className="mb-6 text-sm text-muted-foreground">
              Invited by{' '}
              <span className="font-medium text-foreground">{invite.invitedByName}</span>
            </p>
          )}

          {/* Feature bullets */}
          <ul className="mt-4 space-y-3">
            {[
              "Full access to your role's workspace",
              'Secure login with your own credentials',
              'Manage your profile and preferences',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                <CheckCircle2 className="size-4 flex-shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom — Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-2">
            <div className="flex size-7 items-center justify-center rounded-md bg-brand shadow-card">
              <Zap className="size-3.5 text-white" />
            </div>
            <span className="text-sm font-bold tracking-tight text-foreground">HackFlow</span>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">The hackathon management platform</p>
        </div>
      </div>

      {/* ── Right panel (form) ─────────────────────────────────────── */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <Link href="/" className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="flex size-8 items-center justify-center rounded-lg bg-brand shadow-card">
              <Zap className="size-4 text-white" />
            </div>
            <span className="font-bold tracking-tight text-foreground">HackFlow</span>
          </Link>

          <StepIndicator step={step} />

          {/* ── Step 1: Profile ───────────────────────────────────── */}
          {step === 1 && (
            <div>
              <h1 className="mb-1 text-2xl font-extrabold tracking-tight text-foreground">
                Create your account
              </h1>
              <p className="mb-6 text-sm text-muted-foreground">
                You&apos;ve been invited to join{' '}
                <span className="font-medium text-primary">
                  {invite.institutionName ?? 'the organization'}
                </span>
                {invite.roleName && (
                  <>
                    {' '}as{' '}
                    <span className="font-medium text-primary">{invite.roleName}</span>
                  </>
                )}.
              </p>

              <div className="space-y-4">
                {/* Email (disabled) */}
                <div>
                  <label className="mb-2 block mono-label-sm text-muted-foreground">Email</label>
                  <input
                    value={invite.email}
                    disabled
                    className={`${INPUT} cursor-not-allowed opacity-50`}
                  />
                </div>

                {/* Full name */}
                <div>
                  <label className="mb-2 block mono-label-sm text-muted-foreground">Full Name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={INPUT}
                    placeholder="Your full name"
                    required
                    autoFocus
                  />
                </div>

                {/* Username */}
                <div>
                  <label className="mb-2 block mono-label-sm text-muted-foreground">Username</label>
                  <div className="relative">
                    <input
                      value={username}
                      onChange={(e) =>
                        setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))
                      }
                      className={`${INPUT} pr-9 ${
                        usernameStatus === 'taken'
                          ? 'border-red-500/60 focus:border-red-500 focus:ring-red-500/20'
                          : usernameStatus === 'available'
                          ? 'border-primary/60'
                          : ''
                      }`}
                      placeholder="choose_a_username"
                      minLength={3}
                      required
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {usernameStatus === 'checking' && (
                        <Loader2 className="size-4 animate-spin text-muted-foreground" />
                      )}
                      {usernameStatus === 'available' && (
                        <CheckCircle2 className="size-4 text-primary" />
                      )}
                      {usernameStatus === 'taken' && (
                        <XCircle className="size-4 text-red-400" />
                      )}
                    </div>
                  </div>
                  <p
                    className={`mt-1 text-[11px] ${
                      usernameStatus === 'available'
                        ? 'text-primary'
                        : usernameStatus === 'taken'
                        ? 'text-red-400'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {usernameStatus === 'available'
                      ? '✓ Available'
                      : usernameStatus === 'taken'
                      ? '✗ Username already taken — try another'
                      : 'Lowercase letters, numbers, underscores only'}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!step1Valid}
                  onClick={() => setStep(2)}
                  className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all"
                >
                  Continue →
                </button>
              </div>
            </div>
          )}

          {/* ── Step 2: Security ──────────────────────────────────── */}
          {step === 2 && (
            <div>
              <h1 className="mb-1 text-2xl font-extrabold tracking-tight text-foreground">
                Secure your account
              </h1>
              <p className="mb-6 text-sm text-muted-foreground">
                Choose a strong password to protect your workspace.
              </p>

              <div className="space-y-4">
                {/* Password */}
                <div>
                  <label className="mb-2 block mono-label-sm text-muted-foreground">Password</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${INPUT} pr-10`}
                      placeholder="••••••••"
                      minLength={8}
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>

                  {/* Strength bar */}
                  {password.length > 0 && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {([1, 2, 3, 4] as const).map((lvl) => (
                          <div
                            key={lvl}
                            className={`h-1 flex-1 rounded-full transition-all ${
                              strength >= lvl ? STRENGTH_BAR_COLOR[strength] : 'bg-muted'
                            }`}
                          />
                        ))}
                      </div>
                      <p className={`text-[11px] ${STRENGTH_TEXT_COLOR[strength]}`}>
                        {STRENGTH_LABEL[strength]} — min 8 chars, add uppercase, numbers &amp;
                        symbols for stronger security
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirm password */}
                <div>
                  <label className="mb-2 block mono-label-sm text-muted-foreground">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      className={`${INPUT} pr-10 ${
                        confirm.length > 0 && confirm !== password
                          ? 'border-red-500/60 focus:border-red-500 focus:ring-red-500/20'
                          : confirm.length > 0 && confirm === password
                          ? 'border-primary/60'
                          : ''
                      }`}
                      placeholder="••••••••"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      tabIndex={-1}
                    >
                      {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {confirm.length > 0 && confirm !== password && (
                    <p className="mt-1 text-[11px] text-red-400">Passwords don&apos;t match</p>
                  )}
                  {confirm.length > 0 && confirm === password && password.length >= 8 && (
                    <p className="mt-1 text-[11px] text-primary">✓ Passwords match</p>
                  )}
                </div>

                {error && <p className="text-sm text-red-400">{error}</p>}

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 rounded-lg border border-border py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    disabled={!step2Valid}
                    onClick={handleCreateAccount}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all"
                  >
                    {submitting && <Loader2 className="size-4 animate-spin" />}
                    Create Account
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 3: Success ───────────────────────────────────── */}
          {step === 3 && (
            <div className="text-center">
              <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/10 pulse-emerald">
                <CheckCircle2 className="size-10 text-primary" />
              </div>
              <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-foreground">
                You&apos;re in!
              </h1>
              <p className="mb-3 text-base text-muted-foreground">
                Welcome to{' '}
                <span className="font-semibold text-primary">
                  {invite.institutionName ?? 'the organization'}
                </span>
              </p>
              {invite.roleName && (
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5">
                  <ShieldCheck className="size-3.5 text-primary" />
                  <span className="text-sm font-semibold text-primary">{invite.roleName}</span>
                </div>
              )}
              <p className="mb-5 text-sm text-muted-foreground">
                Redirecting to your dashboard in{' '}
                <span className="font-bold text-foreground">{countdown}</span>…
              </p>
              <Link
                href={isAdmin ? '/admin' : '/dashboard'}
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all"
              >
                Go to Dashboard →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      }
    >
      <AcceptInner />
    </Suspense>
  );
}
