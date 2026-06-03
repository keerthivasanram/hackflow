'use client';

import { useState, useEffect, use } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Trash2, Loader2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { getHackathon, updateHackathon } from '@/lib/services/hackathon.service';
import { useAuthStore } from '@/store/authStore';
import { usePermissions } from '@/hooks/usePermissions';
import { cn } from '@/lib/utils';
import type { Hackathon, HackathonStatus, HackathonFormData } from '@/lib/types';

const schema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters'),
  description: z.string().min(50, 'Description must be at least 50 characters'),
  theme: z.string().optional(),
  rules: z.string().optional(),
  startDate: z.string().min(1, 'Start date required'),
  endDate: z.string().min(1, 'End date required'),
  submissionDeadline: z.string().min(1, 'Submission deadline required'),
  prizePool: z.string().optional(),
  maxTeamSize: z.number().min(1).max(20),
  minTeamSize: z.number().min(1).max(20),
  status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'UPCOMING', 'ACTIVE', 'JUDGING', 'COMPLETED', 'REJECTED', 'ARCHIVED']),
  prizes: z.array(z.object({
    rank: z.number(),
    title: z.string().min(1),
    description: z.string().optional(),
    amount: z.string().optional(),
  })),
});

type FormData = z.infer<typeof schema>;

const STATUS_OPTIONS: { value: HackathonStatus; label: string }[] = [
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'JUDGING', label: 'Judging' },
  { value: 'COMPLETED', label: 'Completed' },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h2 className="text-sm font-semibold text-foreground mb-4">{title}</h2>
      {children}
    </div>
  );
}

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

const INPUT_CLASS = 'w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring';

interface Props { params: Promise<{ id: string }> }

function toDatetimeLocal(iso: string) {
  if (!iso) return '';
  return iso.slice(0, 16);
}

export default function EditHackathonPage({ params }: Props) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuthStore();
  const { can } = usePermissions();
  const [hackathon, setHackathon] = useState<Hackathon | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const { register, control, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { maxTeamSize: 4, minTeamSize: 1, status: 'DRAFT', prizes: [] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'prizes' });

  useEffect(() => {
    async function load() {
      try {
        const h = await getHackathon(id);
        setHackathon(h);
        reset({
          title: h.title,
          description: h.description,
          theme: h.theme ?? '',
          rules: h.rules ?? '',
          startDate: toDatetimeLocal(h.startDate),
          endDate: toDatetimeLocal(h.endDate),
          submissionDeadline: toDatetimeLocal(h.submissionDeadline),
          prizePool: h.prizePool ?? '',
          maxTeamSize: h.maxTeamSize,
          minTeamSize: h.minTeamSize,
          status: h.status,
          prizes: (h.prizes ?? []).map((p) => ({ rank: p.rank, title: p.title, description: p.description ?? '', amount: p.amount ?? '' })),
        });
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, reset]);

  async function onSubmit(data: FormData) {
    setSaving(true);
    try {
      await updateHackathon(id, data as Partial<HackathonFormData>);
      router.push(`/hackathon/${id}`);
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <AppShell><LoadingState variant="page" /></AppShell>;
  if (!hackathon) return null;

  const isOwnEvent = user?.id === hackathon.organizerId;
  const canEdit = can('event:edit_any') || (can('event:edit_own') && isOwnEvent);
  if (!canEdit) {
    return (
      <AppShell>
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-lg font-semibold text-foreground">Access Denied</p>
          <p className="text-sm text-muted-foreground mt-1">You don&apos;t have permission to edit this hackathon.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title="Edit Hackathon"
        description={hackathon.title}
        breadcrumbs={[
          { label: 'Hackathons', href: '/hackathon' },
          { label: hackathon.title, href: `/hackathon/${id}` },
          { label: 'Edit' },
        ]}
      />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 max-w-3xl">
        <Section title="Basic Information">
          <div className="space-y-4">
            <Field label="Event Title" error={errors.title?.message}>
              <input type="text" {...register('title')} className={cn(INPUT_CLASS, errors.title && 'border-red-400')} placeholder="AI Innovation Challenge 2025" />
            </Field>
            <Field label="Description" error={errors.description?.message} hint="Min. 50 characters.">
              <textarea {...register('description')} rows={5} className={cn(INPUT_CLASS, 'resize-none', errors.description && 'border-red-400')} />
            </Field>
            <Field label="Theme (optional)">
              <input type="text" {...register('theme')} className={INPUT_CLASS} />
            </Field>
          </div>
        </Section>

        <Section title="Status">
          <Field label="Event Status">
            <select {...register('status')} className={INPUT_CLASS}>
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </Field>
        </Section>

        <Section title="Dates">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Start Date" error={errors.startDate?.message}>
              <input type="datetime-local" {...register('startDate')} className={cn(INPUT_CLASS, errors.startDate && 'border-red-400')} />
            </Field>
            <Field label="End Date" error={errors.endDate?.message}>
              <input type="datetime-local" {...register('endDate')} className={cn(INPUT_CLASS, errors.endDate && 'border-red-400')} />
            </Field>
            <Field label="Submission Deadline" error={errors.submissionDeadline?.message}>
              <input type="datetime-local" {...register('submissionDeadline')} className={cn(INPUT_CLASS, errors.submissionDeadline && 'border-red-400')} />
            </Field>
          </div>
        </Section>

        <Section title="Team Settings">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Minimum Team Size">
              <input type="number" min={1} max={20} {...register('minTeamSize', { valueAsNumber: true })} className={INPUT_CLASS} />
            </Field>
            <Field label="Maximum Team Size">
              <input type="number" min={1} max={20} {...register('maxTeamSize', { valueAsNumber: true })} className={INPUT_CLASS} />
            </Field>
          </div>
        </Section>

        <Section title="Rules (optional)">
          <textarea {...register('rules')} rows={6} className={cn(INPUT_CLASS, 'resize-none')} />
        </Section>

        <Section title="Prizes">
          <div className="space-y-3">
            <Field label="Total Prize Pool (optional)">
              <input type="text" {...register('prizePool')} className={INPUT_CLASS} placeholder="$10,000" />
            </Field>
            <div className="space-y-2">
              {fields.map((field, i) => (
                <div key={field.id} className="grid grid-cols-[auto_1fr_1fr_auto] gap-2 items-start">
                  <div className="flex size-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600 text-sm font-bold mt-0.5">
                    #{i + 1}
                  </div>
                  <input type="hidden" {...register(`prizes.${i}.rank`)} value={i + 1} />
                  <input type="text" {...register(`prizes.${i}.title`)} placeholder="Prize title" className={INPUT_CLASS} />
                  <input type="text" {...register(`prizes.${i}.amount`)} placeholder="Amount (e.g. $5,000)" className={INPUT_CLASS} />
                  <button
                    type="button"
                    onClick={() => remove(i)}
                    className="flex size-9 items-center justify-center rounded-lg border border-border hover:bg-red-50 hover:text-red-600 transition-colors text-muted-foreground mt-0.5"
                    disabled={fields.length <= 1}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => append({ rank: fields.length + 1, title: '', amount: '' })}
              className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:border-primary hover:text-primary transition-colors"
            >
              <Plus className="size-4" /> Add prize tier
            </button>
          </div>
        </Section>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-border px-6 py-2.5 text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            Save Changes
          </button>
        </div>
      </form>
    </AppShell>
  );
}
