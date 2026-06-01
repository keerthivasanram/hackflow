'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useParams } from 'next/navigation';
import {
  Zap, Loader2, AlertCircle, CheckCircle2, XCircle, CalendarDays,
  Building2, Lock, Eye, EyeOff, Check, ArrowRight, Users,
} from 'lucide-react';
import { getEventInvite, acceptEventInvite } from '@/lib/services/event-invite.service';
import { checkUsernameAvailable } from '@/lib/services/invitation.service';
import { useAuthStore } from '@/store/authStore';
import { formatDate } from '@/lib/utils';
import type { EventInviteLink } from '@/lib/types';

// ── Shared input style (matches /invite/accept) ──────────────────────────
const INPUT =
  'w-full rounded-lg border border-border bg-input px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-colors';

// ── Password strength ─────────────────────────────────────────────────────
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
const STRENGTH_BAR = ['', 'bg-red-500', 'bg-amber-400', 'bg-blue-400', 'bg-primary'] as const;
const STRENGTH_TEXT = ['', 'text-red-400', 'text-amber-400', 'text-blue-400', 'text-primary'] as const;

// ── Step indicator ────────────────────────────────────────────────────────
const STEPS = ['Profile', 'Security', 'Done'] as const;

function StepIndicator({ step }: { step: 1 | 2 | 3 }) {
  return (
    <div className="flex items-center gap-1.5 mb-6">
      {STEPS.map((label, i) => {
        const n = (i + 1) as 1 | 2 | 3;
        const done = step > n;
        const active = step === n;
        return (
          <div key={label} className="flex items-center gap-1.5">
            <div className={`flex size-6 items-center justify-center rounded-full text-[10px] font-bold transition-all ${
              done ? 'bg-brand text-white' :
              active ? 'border border-primary bg-primary/10 text-primary' :
              'border border-border bg-muted text-muted-foreground'
            }`}>
              {done ? <Check className="size-3" /> : n}
            </div>
            <span className={`text-[11px] font-medium ${active ? 'text-foreground' : done ? 'text-primary' : 'text-muted-foreground'}`}>
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <div className={`h-px w-5 mx-0.5 transition-colors ${step > n ? 'bg-primary' : 'bg-border'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Event preview card (left panel) ───────────────────────────────────────
function EventPreviewCard({ link }: { link: EventInviteLink }) {
  return (
    <div className="space-y-5 relative z-10">
      {/* HackFlow logo */}
      <div className="flex items-center gap-2 mb-8">
        <div className="flex size-7 items-center justify-center rounded-md bg-brand shadow-card">
          <Zap className="size-3.5 text-white" />
        </div>
        <span className="text-sm font-bold tracking-tight text-foreground">HackFlow</span>
      </div>

      {/* Privacy badge */}
      <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1">
        <Lock className="size-3 text-amber-400" />
        <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">Private Event Invite</span>
      </div>

      {/* Event info */}
      <div>
        <p className="mono-label-sm text-primary mb-1">// YOU&apos;VE BEEN INVITED TO</p>
        <h2 className="text-2xl font-extrabold tracking-tight text-foreground leading-tight">
          {link.eventTitle}
        </h2>
        <div className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
          <Building2 className="size-4 text-muted-foreground" />
          <span className="font-medium text-foreground">{link.institutionName}</span>
        </div>
      </div>

      {/* What you get */}
      <ul className="space-y-2.5 mt-2">
        {[
          'Create your HackFlow account',
          `Join ${link.institutionName} as a member`,
          'Register for this event',
          'Form or join a team',
        ].map((item) => (
          <li key={item} className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <CheckCircle2 className="size-4 flex-shrink-0 text-primary" />
            {item}
          </li>
        ))}
      </ul>

      {/* Expiry note */}
      <p className="text-[11px] text-muted-foreground">
        This invite expires on {formatDate(link.expiresAt)}.
        {link.maxUses != null && ` · ${link.maxUses - link.usedCount} spots remaining.`}
      </p>
    </div>
  );
}

// ── Main page component ───────────────────────────────────────────────────
export default function JoinEventPage() {
  const params = useParams<{ token: string }>();
  const token = params.token ?? '';
  const router = useRouter();
  const { setAuth, user } = useAuthStore();

  const [link, setLink] = useState<EventInviteLink | null>(null);
  const [loading, setLoading] = useState(true);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [countdown, setCountdown] = useState(3);

  // Step 1
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');

  // Step 2
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [showCf, setShowCf] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Load invite link
  useEffect(() => {
    getEventInvite(token).then(setLink).finally(() => setLoading(false));
  }, [token]);

  // Username debounce
  useEffect(() => {
    if (username.length < 3) { setUsernameStatus('idle'); return; }
    setUsernameStatus('checking');
    const t = setTimeout(async () => {
      try {
        const avail = await checkUsernameAvailable(username);
        setUsernameStatus(avail ? 'available' : 'taken');
      } catch { setUsernameStatus('idle'); }
    }, 600);
    return () => clearTimeout(t);
  }, [username]);

  // Step 3 countdown
  useEffect(() => {
    if (step !== 3) return;
    if (countdown <= 0) { router.push('/dashboard'); return; }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, countdown, router]);

  async function handleCreateAccount() {
    if (!link) return;
    setSubmitting(true);
    setError('');
    try {
      const { user: newUser, token: jwt } = await acceptEventInvite(token, { name, username, password });
      setAuth(newUser, jwt);
      setStep(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── Invalid / expired link ───────────────────────────────────────────────
  if (!link) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="max-w-sm rounded-2xl border border-border bg-card p-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-red-500/10 text-red-400">
            <AlertCircle className="size-6" />
          </div>
          <h1 className="text-lg font-bold text-foreground">Invite link invalid</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This event invite link is invalid, expired, or has reached its usage limit.
          </p>
          <p className="mt-2 text-xs text-muted-foreground">Contact the event organizer for a new link.</p>
          <Link href="/" className="mt-5 inline-block mono-label-sm text-primary hover:text-primary">
            GO TO HOME →
          </Link>
        </div>
      </div>
    );
  }

  // ── Already logged in — check org match ─────────────────────────────────
  if (user) {
    const isOrgMember = user.institution?.id === link.institutionId;
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-6">
        <div className="max-w-sm rounded-2xl border border-border bg-card p-8 text-center">
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-primary/10">
            {isOrgMember ? (
              <CheckCircle2 className="size-6 text-primary" />
            ) : (
              <Lock className="size-6 text-amber-400" />
            )}
          </div>
          <h1 className="text-lg font-bold text-foreground">
            {isOrgMember ? `Welcome, ${user.name}!` : 'Private Event'}
          </h1>

          {isOrgMember ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                You&apos;re already a member of{' '}
                <span className="font-medium text-primary">{link.institutionName}</span>.
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Head over to the event page to register your team.
              </p>
              <Link
                href={`/hackathon/${link.eventId}`}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all"
              >
                Go to Event <ArrowRight className="size-4" />
              </Link>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-muted-foreground">
                This event is private to{' '}
                <span className="font-medium text-amber-300">{link.institutionName}</span>.
              </p>
              {user.institution && (
                <p className="mt-1 text-xs text-muted-foreground">
                  You&apos;re currently in {user.institution.name}.
                </p>
              )}
              <p className="mt-3 text-xs text-muted-foreground">
                Contact the event organizer if you believe you should have access.
              </p>
              <Link href="/dashboard" className="mt-5 inline-block mono-label-sm text-primary hover:text-primary">
                GO TO DASHBOARD
              </Link>
            </>
          )}
        </div>
      </div>
    );
  }

  // ── New user onboarding ──────────────────────────────────────────────────
  const strength = passwordStrength(password);
  const passwordsMatch = password.length >= 8 && confirm === password;
  const step1Valid = name.trim().length > 0 && username.length >= 3 && usernameStatus === 'available';
  const step2Valid = passwordsMatch && !submitting;

  return (
    <div className="min-h-screen bg-background flex">
      {/* ── Left panel — event preview (desktop) ─────────────────────────── */}
      <div className="hidden lg:flex lg:w-[42%] flex-col justify-between p-10 grid-bg relative overflow-hidden border-r border-border">
        <div className="pointer-events-none absolute -left-24 top-16 size-80 rounded-full bg-primary/20 blur-[110px]" />
        <div className="pointer-events-none absolute -right-20 bottom-16 size-64 rounded-full bg-primary/10 blur-[90px]" />
        <EventPreviewCard link={link} />

        {/* Bottom — org isolation note */}
        <div className="relative z-10 rounded-lg border border-border bg-muted/20 p-3">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 size-3.5 flex-shrink-0 text-muted-foreground" />
            <p className="text-xs text-muted-foreground">
              This is a private org event. Your account and data will only be visible within{' '}
              <span className="font-medium text-muted-foreground">{link.institutionName}</span>.
              No other college can see your participation.
            </p>
          </div>
        </div>
      </div>

      {/* ── Right panel — form ────────────────────────────────────────────── */}
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Mobile header */}
          <div className="mb-6 lg:hidden">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex size-7 items-center justify-center rounded-md bg-brand shadow-card">
                <Zap className="size-3.5 text-white" />
              </div>
              <span className="font-bold tracking-tight text-foreground">HackFlow</span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 mb-2">
              <Lock className="size-3 text-amber-400" />
              <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-300">Private Event Invite</span>
            </div>
            <p className="text-sm text-muted-foreground">
              Join <span className="font-medium text-primary">{link.eventTitle}</span> at{' '}
              <span className="font-medium text-foreground">{link.institutionName}</span>
            </p>
          </div>

          <StepIndicator step={step} />

          {/* ── Step 1: Profile ──────────────────────────────────────────── */}
          {step === 1 && (
            <div>
              <h1 className="mb-1 text-2xl font-extrabold tracking-tight text-foreground">
                Create your account
              </h1>
              <p className="mb-6 text-sm text-muted-foreground">
                You&apos;ll join{' '}
                <span className="font-medium text-primary">{link.institutionName}</span>{' '}
                and get access to{' '}
                <span className="font-medium text-foreground">{link.eventTitle}</span>.
              </p>

              <div className="space-y-4">
                {/* Full name */}
                <div>
                  <label className="mb-2 block mono-label-sm text-muted-foreground">Full Name</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={INPUT}
                    placeholder="Your full name"
                    autoFocus
                  />
                </div>

                {/* Username */}
                <div>
                  <label className="mb-2 block mono-label-sm text-muted-foreground">Username</label>
                  <div className="relative">
                    <input
                      value={username}
                      onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ''))}
                      className={`${INPUT} pr-9 ${
                        usernameStatus === 'taken' ? 'border-red-500/60 focus:border-red-500 focus:ring-red-500/20' :
                        usernameStatus === 'available' ? 'border-primary/60' : ''
                      }`}
                      placeholder="choose_a_username"
                      minLength={3}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      {usernameStatus === 'checking' && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
                      {usernameStatus === 'available' && <CheckCircle2 className="size-4 text-primary" />}
                      {usernameStatus === 'taken' && <XCircle className="size-4 text-red-400" />}
                    </div>
                  </div>
                  <p className={`mt-1 text-[11px] ${
                    usernameStatus === 'available' ? 'text-primary' :
                    usernameStatus === 'taken' ? 'text-red-400' : 'text-muted-foreground'
                  }`}>
                    {usernameStatus === 'available' ? '✓ Available' :
                     usernameStatus === 'taken' ? '✗ Already taken — try another' :
                     'Lowercase letters, numbers, underscores only'}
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

          {/* ── Step 2: Security ─────────────────────────────────────────── */}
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
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className={`${INPUT} pr-10`}
                      placeholder="••••••••"
                      minLength={8}
                      autoFocus
                    />
                    <button type="button" onClick={() => setShowPw((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors" tabIndex={-1}>
                      {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {password.length > 0 && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {([1, 2, 3, 4] as const).map((lvl) => (
                          <div key={lvl} className={`h-1 flex-1 rounded-full transition-all ${strength >= lvl ? STRENGTH_BAR[strength] : 'bg-muted'}`} />
                        ))}
                      </div>
                      <p className={`text-[11px] ${STRENGTH_TEXT[strength]}`}>
                        {STRENGTH_LABEL[strength]} — min 8 chars, add uppercase, numbers &amp; symbols
                      </p>
                    </div>
                  )}
                </div>

                {/* Confirm */}
                <div>
                  <label className="mb-2 block mono-label-sm text-muted-foreground">Confirm Password</label>
                  <div className="relative">
                    <input
                      type={showCf ? 'text' : 'password'}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      className={`${INPUT} pr-10 ${
                        confirm.length > 0 && confirm !== password ? 'border-red-500/60 focus:border-red-500 focus:ring-red-500/20' :
                        confirm.length > 0 && confirm === password ? 'border-primary/60' : ''
                      }`}
                      placeholder="••••••••"
                    />
                    <button type="button" onClick={() => setShowCf((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors" tabIndex={-1}>
                      {showCf ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  {confirm.length > 0 && confirm !== password && (
                    <p className="mt-1 text-[11px] text-red-400">Passwords don&apos;t match</p>
                  )}
                  {confirm.length > 0 && confirm === password && password.length >= 8 && (
                    <p className="mt-1 text-[11px] text-primary">✓ Passwords match</p>
                  )}
                </div>

                {error && (
                  <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/10 p-3">
                    <AlertCircle className="mt-0.5 size-4 flex-shrink-0 text-red-400" />
                    <p className="text-sm text-red-400">{error}</p>
                  </div>
                )}

                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => setStep(1)}
                    className="flex-1 rounded-lg border border-border py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors">
                    ← Back
                  </button>
                  <button type="button" disabled={!step2Valid} onClick={handleCreateAccount}
                    className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all">
                    {submitting && <Loader2 className="size-4 animate-spin" />}
                    {submitting ? 'Creating…' : 'Create Account & Join'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── Step 3: Success ──────────────────────────────────────────── */}
          {step === 3 && (
            <div className="text-center">
              <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/10 pulse-emerald">
                <CheckCircle2 className="size-10 text-primary" />
              </div>
              <h1 className="mb-2 text-2xl font-extrabold tracking-tight text-foreground">
                You&apos;re in!
              </h1>
              <p className="mb-1 text-base text-muted-foreground">
                Welcome to{' '}
                <span className="font-semibold text-primary">{link.institutionName}</span>
              </p>
              <p className="mb-5 text-sm text-muted-foreground">
                You can now join a team and register for{' '}
                <span className="font-medium text-foreground">{link.eventTitle}</span>.
              </p>
              <p className="mb-5 text-sm text-muted-foreground">
                Redirecting to your dashboard in{' '}
                <span className="font-bold text-foreground">{countdown}</span>…
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-brand px-6 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 transition-all"
              >
                <Users className="size-4" /> Go to Dashboard
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
