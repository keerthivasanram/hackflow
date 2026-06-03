'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ChevronLeft, ChevronRight, Save, Rocket, Globe, Lock, Link2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/common/PageHeader';
import { EventTypeSelector } from '@/components/hackathon/EventTypeSelector';
import { WizardSteps, type WizardStep } from '@/components/hackathon/WizardSteps';
import { Section } from '@/components/event-engine/steps';
import {
  STEP_COMPONENTS, createInitialState, type BuilderState,
} from '@/components/event-engine/steps';
import { getConfigSteps, getEventType, EVENT_TYPES } from '@/lib/event-engine/registry';
import { createHackathon, publishHackathon } from '@/lib/services/hackathon.service';
import { toast } from '@/store/toastStore';
import { usePermissions } from '@/hooks/usePermissions';
import { cn } from '@/lib/utils';
import type { HackathonFormData, EventAccessMode } from '@/lib/types';

// ── Privacy selector component ────────────────────────────────────────────

const ACCESS_MODES: { mode: EventAccessMode; label: string; description: string; icon: React.ElementType }[] = [
  { mode: 'PUBLIC', label: 'Public', description: 'Anyone on HackFlow can browse and register', icon: Globe },
  { mode: 'ORG_MEMBERS_ONLY', label: 'Org Members Only', description: 'Only current members of your organization can register', icon: Lock },
  { mode: 'INVITE_LINK', label: 'Invite Link', description: 'Share a private link — students create account and join in one step', icon: Link2 },
];

function PrivacySelector({ value, onChange, orgName }: { value: EventAccessMode; onChange: (m: EventAccessMode) => void; orgName?: string }) {
  return (
    <div className="space-y-2">
      {ACCESS_MODES.map(({ mode, label, description, icon: Icon }) => (
        <button
          key={mode}
          type="button"
          onClick={() => onChange(mode)}
          className={cn(
            'flex w-full items-start gap-3 rounded-lg border p-3.5 text-left transition-all',
            value === mode
              ? 'border-primary/40 bg-primary/10 ring-1 ring-ring/20'
              : 'border-border bg-transparent hover:border-border/60 hover:bg-muted/30',
          )}
        >
          <div className={cn('mt-0.5 flex size-7 flex-shrink-0 items-center justify-center rounded-md',
            value === mode ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground')}>
            <Icon className="size-4" />
          </div>
          <div className="min-w-0">
            <p className={cn('text-sm font-semibold', value === mode ? 'text-primary' : 'text-foreground')}>{label}</p>
            <p className="text-xs text-muted-foreground">{description}</p>
          </div>
          <div className={cn('ml-auto mt-1 size-4 flex-shrink-0 rounded-full border-2 transition-all',
            value === mode ? 'border-primary bg-primary' : 'border-border bg-transparent')} />
        </button>
      ))}
      {value !== 'PUBLIC' && orgName && (
        <p className="text-xs text-muted-foreground pl-1">
          🔒 This event will be scoped to <span className="font-medium text-foreground">{orgName}</span>.
          Students from other colleges cannot register.
        </p>
      )}
    </div>
  );
}

/**
 * Dynamic Event Builder.
 *
 * Step 0 selects an event type. From there, the wizard steps are derived from
 * the type's modules in the registry — there is NO hardcoded step list and no
 * `if (type === 'ctf')` branching. Adding a module/type changes the flow with
 * zero edits here.
 */
export default function CreateEventPage() {
  const router = useRouter();
  const { institution, can } = usePermissions();
  const [typeKey, setTypeKey] = useState<string>('');
  const [step, setStep] = useState(0); // 0 = type selection; 1..N = module config steps
  const [form, setForm] = useState<BuilderState>(() => createInitialState(EVENT_TYPES[0].key));
  const [completed, setCompleted] = useState<Set<number>>(new Set());
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  // Privacy / org scoping
  const [accessMode, setAccessMode] = useState<EventAccessMode>('PUBLIC');
  const showPrivacy = Boolean(institution?.id) && can('event:create');

  const update = <K extends keyof BuilderState>(key: K, value: BuilderState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  // Modules with a config step, derived from the selected type.
  const configModules = useMemo(() => (typeKey ? getConfigSteps(typeKey) : []), [typeKey]);

  // Wizard steps = [Event Type] + one step per config module.
  const wizardSteps = useMemo<WizardStep[]>(() => [
    { id: 'type', label: 'Event Type' },
    ...configModules.map((m) => ({ id: m.key, label: m.name })),
  ], [configModules]);

  function chooseType(key: string) {
    setTypeKey(key);
    setForm((f) => ({ ...f, typeKey: key }));
  }

  function next() {
    setCompleted((s) => new Set(s).add(step));
    setStep((i) => Math.min(wizardSteps.length - 1, i + 1));
  }
  function prev() { setStep((i) => Math.max(0, i - 1)); }

  function buildPayload(): HackathonFormData {
    const isPrivate = accessMode !== 'PUBLIC';
    return {
      title: form.title,
      description: form.description,
      theme: form.theme || undefined,
      rules: form.rules,
      startDate: form.startDate,
      endDate: form.endDate,
      submissionDeadline: form.submissionDeadline,
      prizePool: form.prizePool || undefined,
      maxTeamSize: form.maxTeamSize,
      minTeamSize: form.minTeamSize,
      prizes: form.prizes,
      // Org-scoping fields
      accessMode,
      institutionId: isPrivate ? institution?.id : undefined,
      institutionName: isPrivate ? institution?.name : undefined,
    };
  }

  async function persist(): Promise<{ id: string }> {
    // The mock service accepts HackathonFormData; module configs ride along in
    // a real backend via event_module_config. (Mock returns the new id.)
    return createHackathon(buildPayload());
  }

  async function handleSaveDraft() {
    setSaving(true);
    try {
      await persist();
      toast.success('Draft saved', 'Your event was saved as a draft.');
      router.push('/hackathon');
    } catch {
      toast.error('Save failed', 'Could not save the draft. Try again.');
    } finally { setSaving(false); }
  }
  async function handlePublish() {
    setPublishing(true);
    try {
      const r = await persist();
      await publishHackathon(r.id);
      toast.success('Event published', 'Participants can now register.');
      router.push(`/hackathon/${r.id}`);
    } catch {
      toast.error('Publish failed', 'Could not publish the event. Try again.');
    } finally { setPublishing(false); }
  }

  const isLastStep = step === wizardSteps.length - 1;
  const onTypeStep = step === 0;
  const activeModule = !onTypeStep ? configModules[step - 1] : null;
  const ActiveStep = activeModule ? STEP_COMPONENTS[activeModule.key] : null;
  const selectedType = typeKey ? getEventType(typeKey) : null;

  return (
    <AppShell>
      <PageHeader
        title="Create Event"
        description="A module-driven builder — your event type decides the steps."
        breadcrumbs={[{ label: 'Events', href: '/hackathon' }, { label: 'Create' }]}
      />

      <div className="grid gap-6 lg:grid-cols-[240px_1fr] items-start">
        <WizardSteps steps={wizardSteps} currentStep={step} completedSteps={completed} onStepClick={(i) => { if (typeKey || i === 0) setStep(i); }} />

        <div className="space-y-5">
          {/* Step 0 — Event type selection */}
          {onTypeStep && (
            <Section title="Choose Event Type" hint="Selecting a type composes the right modules — steps adapt automatically.">
              <EventTypeSelector value={typeKey} onChange={chooseType} />
              {selectedType && (
                <p className="mt-4 text-xs text-muted-foreground">
                  <span className="text-primary font-medium">{selectedType.name}</span> includes{' '}
                  {selectedType.modules.length} modules · {configModules.length} configuration steps.
                </p>
              )}
            </Section>
          )}

          {/* Privacy selector — shown on type step when user belongs to an org */}
          {onTypeStep && showPrivacy && (
            <Section title="Event Privacy" hint="Control who can find and register for this event.">
              <PrivacySelector value={accessMode} onChange={setAccessMode} orgName={institution?.name} />
            </Section>
          )}

          {/* Module config steps */}
          {!onTypeStep && ActiveStep && <ActiveStep form={form} update={update} />}

          {/* Wizard nav */}
          <div className="flex items-center justify-between gap-3 pt-2">
            <button type="button" onClick={prev} disabled={step === 0}
              className="flex items-center gap-1.5 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50 transition-colors">
              <ChevronLeft className="size-4" /> Back
            </button>

            <div className="flex items-center gap-2">
              <button type="button" onClick={handleSaveDraft} disabled={saving || publishing || !form.title}
                className="flex items-center gap-1.5 rounded-lg border border-border px-4 py-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50 transition-colors">
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save Draft
              </button>

              {!isLastStep ? (
                <button type="button" onClick={next} disabled={onTypeStep && !typeKey}
                  className="flex items-center gap-1.5 rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all">
                  Next <ChevronRight className="size-4" />
                </button>
              ) : (
                <button type="button" onClick={handlePublish} disabled={publishing || !form.title || !form.description}
                  className="flex items-center gap-1.5 rounded-lg bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all">
                  {publishing ? <Loader2 className="size-4 animate-spin" /> : <Rocket className="size-4" />} Publish &amp; Fanout
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
