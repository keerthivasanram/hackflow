'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  X, Check, Loader2, Users, ClipboardCheck, ChevronRight, ChevronLeft, Sparkles, Plus
} from 'lucide-react';
import { register as registerEvent } from '@/lib/services/registration.service';
import { createTeam } from '@/lib/services/team.service';
import { toast } from '@/store/toastStore';
import { cn } from '@/lib/utils';
import type { Hackathon } from '@/lib/types';

interface RegistrationModalProps {
  hackathon: Hackathon;
  isOpen: boolean;
  onClose: () => void;
}

export function RegistrationModal({ hackathon, isOpen, onClose }: RegistrationModalProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Form Questionnaire
  const [formData, setFormData] = useState({
    tshirt: 'M',
    dietary: 'None',
    experience: 'Intermediate',
  });

  // Step 2: Team selection
  const [creationMode, setCreationMode] = useState<'create' | 'solo'>('create');
  const [teamName, setTeamName] = useState('');

  if (!isOpen) return null;

  async function handleSubmit() {
    setLoading(true);
    try {
      // 1. Submit Hackathon Registration
      await registerEvent(hackathon.id, formData);

      // 2. If Creation Mode is 'create' and a teamName is provided, create the team
      if (creationMode === 'create' && teamName.trim()) {
        await createTeam(hackathon.id, teamName.trim());
        toast.success(
          'Registration Successful!',
          `You registered for ${hackathon.title} and created team "${teamName}".`
        );
      } else {
        toast.success(
          'Registration Successful!',
          `You have registered successfully for ${hackathon.title}.`
        );
      }

      onClose();
      router.push('/team'); // Redirect to Team page so they can manage members!
    } catch (err) {
      toast.error(
        'Registration Failed',
        err instanceof Error ? err.message : 'Please check your inputs and try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  const INPUT_CLASS =
    'w-full rounded-lg border border-border bg-input px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary focus:ring-2 focus:ring-ring/20 transition-all';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose} />

      {/* Modal Container */}
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-primary/20 bg-card p-6 shadow-dropdown glow-cyan transition-all">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
        >
          <X className="size-4" />
        </button>

        {/* Progress Header */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="size-4 text-primary animate-pulse" />
              Register for Event
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5 max-w-[280px] truncate">{hackathon.title}</p>
          </div>
          <span className="mono-label-sm rounded-md bg-brand-soft border border-primary/20 px-2 py-0.5 text-primary">
            Step {step} of 2
          </span>
        </div>

        {/* Step 1: Questionnaire */}
        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <ClipboardCheck className="size-3.5 text-primary" /> Participant Roster Details
              </label>
              <div className="h-px bg-border mb-3" />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">T-Shirt Size</label>
              <select
                value={formData.tshirt}
                onChange={(e) => setFormData({ ...formData, tshirt: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="S">Small (S)</option>
                <option value="M">Medium (M)</option>
                <option value="L">Large (L)</option>
                <option value="XL">Extra Large (XL)</option>
                <option value="XXL">Double Extra Large (XXL)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Dietary Restrictions</label>
              <input
                type="text"
                value={formData.dietary}
                onChange={(e) => setFormData({ ...formData, dietary: e.target.value })}
                placeholder="Vegetarian, Gluten-free, none..."
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-foreground mb-1.5">Experience Level</label>
              <select
                value={formData.experience}
                onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                className={INPUT_CLASS}
              >
                <option value="Beginner">Beginner (First-time Hacker)</option>
                <option value="Intermediate">Intermediate (1-3 Hackathons)</option>
                <option value="Advanced">Advanced (Veteran Competitor)</option>
              </select>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setStep(2)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-brand py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 transition-opacity"
              >
                Next Step <ChevronRight className="size-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Team Setup */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <Users className="size-3.5 text-primary" /> Team Alignment
              </label>
              <div className="h-px bg-border mb-3" />
            </div>

            {/* Selection Blocks */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setCreationMode('create')}
                className={cn(
                  'flex flex-col items-center justify-center rounded-xl border p-4 text-center transition-all focus:outline-none',
                  creationMode === 'create'
                    ? 'border-primary/50 bg-brand-soft text-primary'
                    : 'border-border bg-input text-muted-foreground hover:border-primary/30 hover:text-foreground'
                )}
              >
                <Plus className="size-5 mb-1.5" />
                <span className="text-xs font-bold">Create Team</span>
                <span className="text-[9px] mt-0.5 opacity-80">Be the leader</span>
              </button>

              <button
                type="button"
                onClick={() => setCreationMode('solo')}
                disabled={!hackathon.allowSoloTeams}
                className={cn(
                  'flex flex-col items-center justify-center rounded-xl border p-4 text-center transition-all focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed',
                  creationMode === 'solo'
                    ? 'border-primary/50 bg-brand-soft text-primary'
                    : 'border-border bg-input text-muted-foreground hover:border-primary/30 hover:text-foreground'
                )}
              >
                <Check className="size-5 mb-1.5" />
                <span className="text-xs font-bold">Solo Registration</span>
                <span className="text-[9px] mt-0.5 opacity-80">Participate solo</span>
              </button>
            </div>

            {creationMode === 'create' ? (
              <div className="space-y-3 pt-2">
                <div>
                  <label className="block text-xs font-medium text-foreground mb-1.5">Team Name</label>
                  <input
                    type="text"
                    value={teamName}
                    onChange={(e) => setTeamName(e.target.value)}
                    placeholder="Neural Ninjas, CodeStorm..."
                    className={INPUT_CLASS}
                    required
                  />
                  <p className="mt-1.5 text-[10px] text-muted-foreground">
                    Creating a team makes you the team leader. You can invite your friends later from your dashboard.
                  </p>
                </div>
              </div>
            ) : (
              <div className="pt-2 rounded-lg border border-dashed border-border bg-input p-3 text-center">
                <p className="text-[10px] text-muted-foreground leading-relaxed">
                  Solo registration will enroll you directly on the roster. You will be able to form or join teams later if you change your mind.
                </p>
              </div>
            )}

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setStep(1)}
                disabled={loading}
                className="flex items-center justify-center gap-1.5 rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-foreground hover:bg-muted disabled:opacity-50 transition-all"
              >
                <ChevronLeft className="size-4" /> Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={loading || (creationMode === 'create' && !teamName.trim())}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-brand py-2.5 text-sm font-bold text-white shadow-card hover:opacity-90 disabled:opacity-50 transition-all"
              >
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Submitting...
                  </>
                ) : (
                  <>
                    Complete Registration <Check className="size-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
