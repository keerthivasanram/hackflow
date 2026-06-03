'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Loader2, ChevronRight, Code2, Briefcase, Check } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import type { RegisterFormData } from '@/lib/types';

const step1Schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, { message: "Passwords don't match", path: ['confirmPassword'] });

const step3Schema = z.object({
  bio: z.string().max(300, 'Bio must be under 300 characters').optional(),
  college: z.string().optional(),
  company: z.string().optional(),
});

type Step1Data = z.infer<typeof step1Schema>;
type Step3Data = z.infer<typeof step3Schema>;

const STEPS = ['Account', 'Role', 'Profile'];

export function RegisterForm() {
  const { register: registerUser, isLoading } = useAuth();
  const [step, setStep] = useState(0);
  const [selectedRole, setSelectedRole] = useState<'PARTICIPANT' | 'ORGANIZER'>('PARTICIPANT');
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>([]);
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const form1 = useForm<Step1Data>({ resolver: zodResolver(step1Schema) });
  const form3 = useForm<Step3Data>({ resolver: zodResolver(step3Schema) });

  function handleStep1(data: Step1Data) {
    setStep1Data(data);
    setStep(1);
  }

  function addSkill(value: string) {
    const s = value.trim();
    if (s && !skills.includes(s)) setSkills([...skills, s]);
    setSkillInput('');
  }

  async function handleStep3(data: Step3Data) {
    if (!step1Data) return;
    setServerError(null);
    try {
      const payload: RegisterFormData = {
        name: step1Data.name,
        email: step1Data.email,
        password: step1Data.password,
        confirmPassword: step1Data.confirmPassword,
        role: selectedRole,
        bio: data.bio,
        skills,
        college: selectedRole === 'PARTICIPANT' ? data.college : undefined,
        company: selectedRole === 'ORGANIZER' ? data.company : undefined,
      };
      await registerUser(payload);
    } catch (e) {
      setServerError(e instanceof Error ? e.message : 'Registration failed');
      setStep(0);
    }
  }

  return (
    <div>
      <span className="inline-block rounded-md border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] font-bold tracking-[0.18em] uppercase text-primary">// Join the arena</span>
      <h1 className="mt-3 text-display text-4xl text-foreground">Pick a <span className="text-gradient-electric">side</span></h1>
      <p className="mt-2 text-sm text-muted-foreground">Compete, organize, or judge — your call.</p>

      {/* Step indicator */}
      <div className="mt-6 flex items-center gap-2">
        {STEPS.map((label, i) => (
          <div key={label} className="flex items-center gap-2">
            <div className={cn(
              'flex size-6 items-center justify-center rounded-full text-xs font-bold transition-colors',
              i < step ? 'bg-primary text-primary-foreground' :
              i === step ? 'bg-primary text-primary-foreground' :
              'bg-muted text-muted-foreground',
            )}>
              {i < step ? <Check className="size-3" /> : i + 1}
            </div>
            <span className={cn('text-xs', i === step ? 'text-foreground font-medium' : 'text-muted-foreground')}>
              {label}
            </span>
            {i < STEPS.length - 1 && <div className={cn('h-px w-8 transition-colors', i < step ? 'bg-primary' : 'bg-border')} />}
          </div>
        ))}
      </div>

      {serverError && (
        <div className="mt-4 rounded-lg bg-red-500/10 border border-red-500/30 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {serverError}
        </div>
      )}

      {/* Step 1: Account */}
      {step === 0 && (
        <form onSubmit={form1.handleSubmit(handleStep1)} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Full name</label>
            <input
              type="text"
              autoComplete="name"
              {...form1.register('name')}
              className={cn('w-full rounded-lg border px-3 py-2.5 text-sm bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring', form1.formState.errors.name ? 'border-red-400' : 'border-border')}
              placeholder="Alex Johnson"
            />
            {form1.formState.errors.name && <p className="mt-1 text-xs text-red-500">{form1.formState.errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Email</label>
            <input
              type="email"
              autoComplete="email"
              {...form1.register('email')}
              className={cn('w-full rounded-lg border px-3 py-2.5 text-sm bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring', form1.formState.errors.email ? 'border-red-400' : 'border-border')}
              placeholder="you@example.com"
            />
            {form1.formState.errors.email && <p className="mt-1 text-xs text-red-500">{form1.formState.errors.email.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                {...form1.register('password')}
                className={cn('w-full rounded-lg border px-3 py-2.5 pr-10 text-sm bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring', form1.formState.errors.password ? 'border-red-400' : 'border-border')}
                placeholder="Min. 8 characters"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {form1.formState.errors.password && <p className="mt-1 text-xs text-red-500">{form1.formState.errors.password.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Confirm password</label>
            <input
              type="password"
              {...form1.register('confirmPassword')}
              className={cn('w-full rounded-lg border px-3 py-2.5 text-sm bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring', form1.formState.errors.confirmPassword ? 'border-red-400' : 'border-border')}
              placeholder="••••••••"
            />
            {form1.formState.errors.confirmPassword && <p className="mt-1 text-xs text-red-500">{form1.formState.errors.confirmPassword.message}</p>}
          </div>
          <button type="submit" className="w-full rounded-lg btn-electric py-3 text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98]">
            Continue <ChevronRight className="size-4" />
          </button>
        </form>
      )}

      {/* Step 2: Role */}
      {step === 1 && (
        <div className="mt-6 space-y-4">
          <p className="text-sm text-muted-foreground">How will you primarily use HackFlow?</p>
          <div className="grid gap-3">
            {[
              { role: 'PARTICIPANT' as const, icon: Code2, title: 'Participant', desc: 'Join hackathons, form teams, and submit projects' },
              { role: 'ORGANIZER' as const, icon: Briefcase, title: 'Organizer', desc: 'Create and manage hackathon events, assign judges' },
            ].map(({ role, icon: Icon, title, desc }) => (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                className={cn(
                  'flex items-start gap-4 rounded-xl border-2 p-4 text-left transition-colors',
                  selectedRole === role ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/40',
                )}
              >
                <div className={cn('flex size-10 flex-shrink-0 items-center justify-center rounded-lg', selectedRole === role ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground')}>
                  <Icon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">{title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
                {selectedRole === role && (
                  <div className="ml-auto flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground flex-shrink-0">
                    <Check className="size-3" />
                  </div>
                )}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(0)} className="flex-1 rounded-lg border border-border py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors">
              Back
            </button>
            <button type="button" onClick={() => setStep(2)} className="flex-1 rounded-lg bg-primary py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 transition-colors flex items-center justify-center gap-2">
              Continue <ChevronRight className="size-4" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Profile */}
      {step === 2 && (
        <form onSubmit={form3.handleSubmit(handleStep3)} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Bio <span className="text-muted-foreground font-normal">(optional)</span></label>
            <textarea
              {...form3.register('bio')}
              rows={3}
              className="w-full rounded-lg border border-border px-3 py-2.5 text-sm bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring resize-none"
              placeholder="Tell us a bit about yourself..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">Skills <span className="text-muted-foreground font-normal">(optional)</span></label>
            <div className="flex gap-2">
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(skillInput); } }}
                className="flex-1 rounded-lg border border-border px-3 py-2 text-sm bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="React, Python, etc."
              />
              <button type="button" onClick={() => addSkill(skillInput)} className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted transition-colors">
                Add
              </button>
            </div>
            {skills.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {skills.map((s) => (
                  <span key={s} className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs text-primary">
                    {s}
                    <button type="button" onClick={() => setSkills(skills.filter((x) => x !== s))} className="ml-0.5 hover:text-primary/60">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {selectedRole === 'PARTICIPANT' && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">College/University <span className="text-muted-foreground font-normal">(optional)</span></label>
              <input
                type="text"
                {...form3.register('college')}
                className="w-full rounded-lg border border-border px-3 py-2.5 text-sm bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="MIT, Stanford, etc."
              />
            </div>
          )}

          {selectedRole === 'ORGANIZER' && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-1.5">Company <span className="text-muted-foreground font-normal">(optional)</span></label>
              <input
                type="text"
                {...form3.register('company')}
                className="w-full rounded-lg border border-border px-3 py-2.5 text-sm bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                placeholder="Company name"
              />
            </div>
          )}

          <div className="flex gap-3">
            <button type="button" onClick={() => setStep(1)} className="flex-1 rounded-lg btn-secondary py-2.5 text-sm font-medium transition-colors">
              Back
            </button>
            <button type="submit" disabled={isLoading} className="flex-1 rounded-lg btn-electric py-3 text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2 active:scale-[0.98]">
              {isLoading && <Loader2 className="size-4 animate-spin" />}
              Create account
            </button>
          </div>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-primary hover:underline">Sign in</Link>
      </p>
    </div>
  );
}
