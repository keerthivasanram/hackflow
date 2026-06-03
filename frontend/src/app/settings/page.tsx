'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X, Plus, CheckCircle } from 'lucide-react';
import { BrowseShell } from '@/components/layout/BrowseShell';
import { PageHeader } from '@/components/common/PageHeader';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { updateProfile, changePassword } from '@/lib/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  bio: z.string().optional(),
  college: z.string().optional(),
  company: z.string().optional(),
  githubUrl: z.string().url('Enter a valid URL').optional().or(z.literal('')),
  linkedinUrl: z.string().url('Enter a valid URL').optional().or(z.literal('')),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword: z.string().min(8, 'At least 8 characters'),
  confirmPassword: z.string().min(1, 'Required'),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Passwords don't match",
  path: ['confirmPassword'],
});

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

const INPUT_CLASS = 'w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring';

function Field({ label, error, children, hint }: { label: string; error?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-1.5">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}

export default function SettingsPage() {
  const { user, updateUser } = useAuthStore();
  const [skillInput, setSkillInput] = useState('');
  const [skills, setSkills] = useState<string[]>(user?.skills ?? []);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [pwdError, setPwdError] = useState('');

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? '',
      bio: user?.bio ?? '',
      college: user?.college ?? '',
      company: user?.company ?? '',
      githubUrl: user?.githubUrl ?? '',
      linkedinUrl: user?.linkedinUrl ?? '',
    },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  function addSkill() {
    const s = skillInput.trim();
    if (s && !skills.includes(s)) setSkills((prev) => [...prev, s]);
    setSkillInput('');
  }

  function removeSkill(skill: string) {
    setSkills((prev) => prev.filter((s) => s !== skill));
  }

  async function onProfileSubmit(data: ProfileForm) {
    setProfileSaving(true);
    setProfileSuccess(false);
    try {
      const updated = await updateProfile({ ...data, skills });
      updateUser(updated);
      setProfileSuccess(true);
      setTimeout(() => setProfileSuccess(false), 3000);
    } finally {
      setProfileSaving(false);
    }
  }

  async function onPasswordSubmit(data: PasswordForm) {
    setPwdSaving(true);
    setPwdError('');
    setPwdSuccess(false);
    try {
      await changePassword(data.currentPassword, data.newPassword);
      setPwdSuccess(true);
      passwordForm.reset();
      setTimeout(() => setPwdSuccess(false), 3000);
    } catch (err) {
      setPwdError(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setPwdSaving(false);
    }
  }

  if (!user) return null;

  return (
    <BrowseShell>
      <PageHeader
        title="Settings"
        description="Manage your account details and preferences."
        breadcrumbs={[{ label: 'Settings' }]}
      />

      <div className="max-w-2xl space-y-6">
        {/* Profile Settings */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-sm font-semibold text-foreground mb-5">Profile Information</h2>

          <div className="flex items-center gap-4 mb-6 pb-5 border-b border-border">
            <AvatarWithFallback name={user.name} avatarUrl={user.avatarUrl} size="lg" />
            <div>
              <p className="text-sm font-medium text-foreground">{user.name}</p>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>

          <form onSubmit={profileForm.handleSubmit(onProfileSubmit)} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full Name" error={profileForm.formState.errors.name?.message}>
                <input type="text" {...profileForm.register('name')} className={cn(INPUT_CLASS, profileForm.formState.errors.name && 'border-red-400')} />
              </Field>
              <Field label="College / University">
                <input type="text" {...profileForm.register('college')} className={INPUT_CLASS} placeholder="MIT, Stanford…" />
              </Field>
            </div>

            <Field label="Bio">
              <textarea {...profileForm.register('bio')} rows={3} className={cn(INPUT_CLASS, 'resize-none')} placeholder="Tell others a bit about yourself…" />
            </Field>

            <Field label="Company / Organization">
              <input type="text" {...profileForm.register('company')} className={INPUT_CLASS} placeholder="Acme Corp" />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="GitHub URL" error={profileForm.formState.errors.githubUrl?.message}>
                <input type="url" {...profileForm.register('githubUrl')} className={cn(INPUT_CLASS, profileForm.formState.errors.githubUrl && 'border-red-400')} placeholder="https://github.com/username" />
              </Field>
              <Field label="LinkedIn URL" error={profileForm.formState.errors.linkedinUrl?.message}>
                <input type="url" {...profileForm.register('linkedinUrl')} className={cn(INPUT_CLASS, profileForm.formState.errors.linkedinUrl && 'border-red-400')} placeholder="https://linkedin.com/in/username" />
              </Field>
            </div>

            <Field label="Skills" hint="Press Enter or click + to add a skill">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } }}
                  placeholder="React, Python, ML…"
                  className={INPUT_CLASS}
                />
                <button
                  type="button"
                  onClick={addSkill}
                  className="flex size-10 items-center justify-center rounded-lg border border-border hover:bg-muted transition-colors text-muted-foreground flex-shrink-0"
                >
                  <Plus className="size-4" />
                </button>
              </div>
              {skills.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {skills.map((s) => (
                    <span key={s} className="flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                      {s}
                      <button type="button" onClick={() => removeSkill(s)} className="hover:text-red-600 transition-colors"><X className="size-3" /></button>
                    </span>
                  ))}
                </div>
              )}
            </Field>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={profileSaving}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {profileSaving ? <Loader2 className="size-4 animate-spin" /> : null}
                Save Profile
              </button>
              {profileSuccess && (
                <span className="flex items-center gap-1.5 text-sm text-green-600">
                  <CheckCircle className="size-4" /> Saved!
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Change Password */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-sm font-semibold text-foreground mb-5">Change Password</h2>

          <form onSubmit={passwordForm.handleSubmit(onPasswordSubmit)} className="space-y-4">
            <Field label="Current Password" error={passwordForm.formState.errors.currentPassword?.message}>
              <input type="password" {...passwordForm.register('currentPassword')} className={cn(INPUT_CLASS, passwordForm.formState.errors.currentPassword && 'border-red-400')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="New Password" error={passwordForm.formState.errors.newPassword?.message}>
                <input type="password" {...passwordForm.register('newPassword')} className={cn(INPUT_CLASS, passwordForm.formState.errors.newPassword && 'border-red-400')} />
              </Field>
              <Field label="Confirm New Password" error={passwordForm.formState.errors.confirmPassword?.message}>
                <input type="password" {...passwordForm.register('confirmPassword')} className={cn(INPUT_CLASS, passwordForm.formState.errors.confirmPassword && 'border-red-400')} />
              </Field>
            </div>
            {pwdError && <p className="text-sm text-red-500">{pwdError}</p>}

            <div className="flex items-center gap-3 pt-1">
              <button
                type="submit"
                disabled={pwdSaving}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                {pwdSaving ? <Loader2 className="size-4 animate-spin" /> : null}
                Update Password
              </button>
              {pwdSuccess && (
                <span className="flex items-center gap-1.5 text-sm text-green-600">
                  <CheckCircle className="size-4" /> Password updated!
                </span>
              )}
            </div>
          </form>
        </div>
      </div>
    </BrowseShell>
  );
}
