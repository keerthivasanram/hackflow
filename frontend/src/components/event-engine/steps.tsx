'use client';

import { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ModuleKey } from '@/lib/event-engine/registry';
import type { EventMode, EventVisibility, DifficultyLevel, ChallengeCategory, ChallengeDifficulty } from '@/lib/types';

// ─── Builder state ────────────────────────────────────────────────

export interface PrizeDraft { rank: number; title: string; amount: string; description?: string }
export interface SponsorDraft { name: string; tier: 'PLATINUM' | 'GOLD' | 'SILVER' | 'BRONZE' | 'COMMUNITY'; websiteUrl?: string }
export interface ScheduleDraft { title: string; type: string; startTime: string; endTime: string }
export interface CriterionDraft { name: string; weight: number; maxScore: number }
export interface ChallengeDraft { title: string; description: string; category: ChallengeCategory; difficulty: ChallengeDifficulty; basePoints: number }

export interface BuilderState {
  typeKey: string;
  mode: EventMode;
  difficultyLevel: DifficultyLevel;
  tags: string[];
  title: string;
  description: string;
  theme: string;
  bannerUrl: string;
  logoUrl: string;
  startDate: string;
  endDate: string;
  submissionDeadline: string;
  registrationDeadline: string;
  scheduleItems: ScheduleDraft[];
  eligibility: string;
  maxParticipants: number | '';
  maxTeams: number | '';
  registrationFee: number | '';
  region: string;
  requireApproval: boolean;
  minTeamSize: number;
  maxTeamSize: number;
  allowSoloTeams: boolean;
  teamFormationDeadline: string;
  criteria: CriterionDraft[];
  challenges: ChallengeDraft[];
  quizQuestionCount: number | '';
  quizTimerMinutes: number | '';
  datasetUrl: string;
  datasetNotes: string;
  mentorEmails: string[];
  certificateEnabled: boolean;
  prizePool: string;
  prizes: PrizeDraft[];
  rules: string;
  codeOfConduct: string;
  sponsors: SponsorDraft[];
  visibility: EventVisibility;
  slug: string;
  publishMessage: string;
}

export function createInitialState(typeKey: string): BuilderState {
  return {
    typeKey,
    mode: 'ONLINE',
    difficultyLevel: 'MIXED',
    tags: [],
    title: '',
    description: '',
    theme: '',
    bannerUrl: '',
    logoUrl: '',
    startDate: '',
    endDate: '',
    submissionDeadline: '',
    registrationDeadline: '',
    scheduleItems: [],
    eligibility: '',
    maxParticipants: '',
    maxTeams: '',
    registrationFee: '',
    region: '',
    requireApproval: false,
    minTeamSize: 1,
    maxTeamSize: 4,
    allowSoloTeams: true,
    teamFormationDeadline: '',
    criteria: [
      { name: 'Innovation', weight: 1, maxScore: 10 },
      { name: 'Technical Complexity', weight: 1, maxScore: 10 },
      { name: 'Presentation', weight: 1, maxScore: 10 },
    ],
    challenges: [],
    quizQuestionCount: 10,
    quizTimerMinutes: 30,
    datasetUrl: '',
    datasetNotes: '',
    mentorEmails: [],
    certificateEnabled: true,
    prizePool: '',
    prizes: [{ rank: 1, title: 'First Place', amount: '' }],
    rules: '',
    codeOfConduct: '',
    sponsors: [],
    visibility: 'PUBLIC',
    slug: '',
    publishMessage: '',
  };
}

export interface StepProps {
  form: BuilderState;
  update: <K extends keyof BuilderState>(key: K, value: BuilderState[K]) => void;
}

// ─── Shared UI ────────────────────────────────────────────────────

export const INPUT_CLASS = 'w-full rounded-lg border border-border bg-input px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-colors';

export function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-5">
        <h2 className="text-base font-bold text-foreground">{title}</h2>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function Field({ label, hint, children, required }: { label: string; hint?: string; children: React.ReactNode; required?: boolean }) {
  return (
    <div>
      <label className="block text-sm font-medium text-foreground mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function TagInput({ value, onChange, placeholder }: { value: string[]; onChange: (next: string[]) => void; placeholder?: string }) {
  const [input, setInput] = useState('');
  const add = () => {
    const v = input.trim();
    if (v && !value.includes(v)) onChange([...value, v]);
    setInput('');
  };
  return (
    <div>
      <div className="flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }}
          placeholder={placeholder} className={INPUT_CLASS} />
        <button type="button" onClick={add} className="flex size-10 items-center justify-center rounded-lg border border-border hover:bg-muted transition-colors text-muted-foreground"><Plus className="size-4" /></button>
      </div>
      {value.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {value.map((t) => (
            <span key={t} className="flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
              {t}<button type="button" onClick={() => onChange(value.filter((x) => x !== t))} className="hover:text-red-400"><X className="size-3" /></button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Step components ──────────────────────────────────────────────

function BasicsStep({ form, update }: StepProps) {
  return (
    <Section title="Basic Information">
      <div className="space-y-4">
        <Field label="Event Title" required>
          <input type="text" value={form.title} onChange={(e) => update('title', e.target.value)} className={INPUT_CLASS} placeholder="AI Innovation Challenge 2025" />
        </Field>
        <Field label="Description" required hint="Min. 50 characters — what makes this event unique.">
          <textarea value={form.description} onChange={(e) => update('description', e.target.value)} rows={5} className={cn(INPUT_CLASS, 'resize-none')} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Theme (optional)">
            <input type="text" value={form.theme} onChange={(e) => update('theme', e.target.value)} className={INPUT_CLASS} placeholder="e.g. AI for Healthcare" />
          </Field>
          <Field label="Mode">
            <select value={form.mode} onChange={(e) => update('mode', e.target.value as EventMode)} className={INPUT_CLASS}>
              <option value="ONLINE">Online</option>
              <option value="IN_PERSON">In-Person</option>
              <option value="HYBRID">Hybrid</option>
            </select>
          </Field>
          <Field label="Difficulty">
            <select value={form.difficultyLevel} onChange={(e) => update('difficultyLevel', e.target.value as DifficultyLevel)} className={INPUT_CLASS}>
              <option value="MIXED">Mixed (all levels)</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>
          </Field>
          <Field label="Banner Image URL">
            <input type="url" value={form.bannerUrl} onChange={(e) => update('bannerUrl', e.target.value)} className={INPUT_CLASS} placeholder="https://..." />
          </Field>
        </div>
        <Field label="Tags" hint="Help users discover your event">
          <TagInput value={form.tags} onChange={(t) => update('tags', t)} placeholder="ai, web3, mobile" />
        </Field>
      </div>
    </Section>
  );
}

function ScheduleStep({ form, update }: StepProps) {
  return (
    <Section title="Dates & Schedule" hint="Set the event timeline and key deadlines.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Start Date" required><input type="datetime-local" value={form.startDate} onChange={(e) => update('startDate', e.target.value)} className={INPUT_CLASS} /></Field>
        <Field label="End Date" required><input type="datetime-local" value={form.endDate} onChange={(e) => update('endDate', e.target.value)} className={INPUT_CLASS} /></Field>
        <Field label="Registration Deadline"><input type="datetime-local" value={form.registrationDeadline} onChange={(e) => update('registrationDeadline', e.target.value)} className={INPUT_CLASS} /></Field>
        <Field label="Submission Deadline" required><input type="datetime-local" value={form.submissionDeadline} onChange={(e) => update('submissionDeadline', e.target.value)} className={INPUT_CLASS} /></Field>
      </div>
      <div className="mt-6 border-t border-border pt-5">
        <p className="text-sm font-semibold text-foreground mb-3">Schedule Items (optional)</p>
        {form.scheduleItems.map((item, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 mb-2">
            <input type="text" value={item.title} onChange={(e) => { const items = [...form.scheduleItems]; items[i] = { ...items[i], title: e.target.value }; update('scheduleItems', items); }} placeholder="Opening Keynote" className={INPUT_CLASS} />
            <input type="datetime-local" value={item.startTime} onChange={(e) => { const items = [...form.scheduleItems]; items[i] = { ...items[i], startTime: e.target.value }; update('scheduleItems', items); }} className={INPUT_CLASS} />
            <button type="button" onClick={() => update('scheduleItems', form.scheduleItems.filter((_, k) => k !== i))} className="flex size-10 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-red-400 hover:bg-red-500/10"><Trash2 className="size-4" /></button>
          </div>
        ))}
        <button type="button" onClick={() => update('scheduleItems', [...form.scheduleItems, { title: '', type: 'WORKSHOP', startTime: '', endTime: '' }])} className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"><Plus className="size-4" /> Add Schedule Item</button>
      </div>
    </Section>
  );
}

function RegistrationStep({ form, update }: StepProps) {
  return (
    <Section title="Registration & Eligibility">
      <div className="space-y-4">
        <Field label="Eligibility" hint="Who can participate? e.g. 'University students', 'Open to all'">
          <input type="text" value={form.eligibility} onChange={(e) => update('eligibility', e.target.value)} className={INPUT_CLASS} placeholder="Open to all" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Max Participants"><input type="number" min={1} value={form.maxParticipants} onChange={(e) => update('maxParticipants', e.target.value ? Number(e.target.value) : '')} className={INPUT_CLASS} placeholder="200" /></Field>
          <Field label="Registration Fee (USD)" hint="Blank = free"><input type="number" min={0} value={form.registrationFee} onChange={(e) => update('registrationFee', e.target.value ? Number(e.target.value) : '')} className={INPUT_CLASS} placeholder="0" /></Field>
          <Field label="Region"><input type="text" value={form.region} onChange={(e) => update('region', e.target.value)} className={INPUT_CLASS} placeholder="Global" /></Field>
        </div>
        <label className="flex items-center gap-2 cursor-pointer">
          <input type="checkbox" checked={form.requireApproval} onChange={(e) => update('requireApproval', e.target.checked)} className="size-4 rounded border-border accent-emerald-500" />
          <span className="text-sm text-foreground">Require organizer approval for registrations</span>
        </label>
      </div>
    </Section>
  );
}

function TeamStep({ form, update }: StepProps) {
  return (
    <Section title="Team Settings">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Min Team Size"><input type="number" min={1} max={20} value={form.minTeamSize} onChange={(e) => update('minTeamSize', Number(e.target.value))} className={INPUT_CLASS} /></Field>
        <Field label="Max Team Size"><input type="number" min={1} max={20} value={form.maxTeamSize} onChange={(e) => update('maxTeamSize', Number(e.target.value))} className={INPUT_CLASS} /></Field>
        <Field label="Max Teams"><input type="number" min={1} value={form.maxTeams} onChange={(e) => update('maxTeams', e.target.value ? Number(e.target.value) : '')} className={INPUT_CLASS} placeholder="50" /></Field>
      </div>
      <label className="mt-4 flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={form.allowSoloTeams} onChange={(e) => update('allowSoloTeams', e.target.checked)} className="size-4 rounded border-border accent-emerald-500" />
        <span className="text-sm text-foreground">Allow solo participation (size-1 teams)</span>
      </label>
    </Section>
  );
}

function SubmissionStep() {
  return (
    <Section title="Submission" hint="Participants submit a project with these fields.">
      <div className="space-y-2 text-sm text-slate-300">
        {['Project title & description', 'GitHub / repository link', 'Demo video URL', 'Tech stack tags', 'File attachments'].map((f) => (
          <div key={f} className="flex items-center gap-2 rounded-lg border border-border/60 bg-black/30 px-3 py-2.5">
            <span className="size-1.5 rounded-full bg-emerald-400" />{f}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-foreground">The submission portal opens to teams once the event is active.</p>
    </Section>
  );
}

function JudgingStep({ form, update }: StepProps) {
  return (
    <Section title="Judging Rubric" hint="Criteria judges use to score submissions.">
      <div className="space-y-2">
        {form.criteria.map((c, i) => (
          <div key={i} className="grid grid-cols-[1fr_auto_auto_auto] gap-2 items-center">
            <input type="text" value={c.name} onChange={(e) => { const cs = [...form.criteria]; cs[i] = { ...cs[i], name: e.target.value }; update('criteria', cs); }} placeholder="Criterion" className={INPUT_CLASS} />
            <input type="number" min={1} max={10} value={c.weight} onChange={(e) => { const cs = [...form.criteria]; cs[i] = { ...cs[i], weight: Number(e.target.value) }; update('criteria', cs); }} className={`${INPUT_CLASS} w-20`} title="Weight" />
            <input type="number" min={1} max={100} value={c.maxScore} onChange={(e) => { const cs = [...form.criteria]; cs[i] = { ...cs[i], maxScore: Number(e.target.value) }; update('criteria', cs); }} className={`${INPUT_CLASS} w-20`} title="Max score" />
            <button type="button" onClick={() => update('criteria', form.criteria.filter((_, k) => k !== i))} className="flex size-10 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-red-400 hover:bg-red-500/10"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => update('criteria', [...form.criteria, { name: '', weight: 1, maxScore: 10 }])} className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"><Plus className="size-4" /> Add Criterion</button>
    </Section>
  );
}

const CHALLENGE_CATEGORIES: ChallengeCategory[] = ['WEB', 'CRYPTO', 'REVERSE_ENG', 'PWN', 'FORENSICS', 'OSINT', 'MOBILE', 'CLOUD', 'HARDWARE', 'MISC'];

function ChallengeStep({ form, update }: StepProps) {
  return (
    <Section title="Challenges" hint="Add a few starter challenges. Full challenge management (flags, files, hints) lives in the event's Challenge Manager after creation.">
      {form.challenges.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No challenges yet — add one below or manage them later.</p>}
      {form.challenges.map((ch, i) => (
        <div key={i} className="rounded-lg border border-border p-4 mb-3">
          <div className="flex items-start justify-between gap-2 mb-3">
            <input type="text" value={ch.title} onChange={(e) => { const cs = [...form.challenges]; cs[i] = { ...cs[i], title: e.target.value }; update('challenges', cs); }} placeholder="SQL Wonderland" className={`${INPUT_CLASS} text-sm font-semibold`} />
            <button type="button" onClick={() => update('challenges', form.challenges.filter((_, k) => k !== i))} className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-red-400 hover:bg-red-500/10"><Trash2 className="size-4" /></button>
          </div>
          <textarea value={ch.description} onChange={(e) => { const cs = [...form.challenges]; cs[i] = { ...cs[i], description: e.target.value }; update('challenges', cs); }} rows={2} placeholder="Challenge description" className={`${INPUT_CLASS} mb-2 resize-none`} />
          <div className="grid grid-cols-3 gap-2">
            <select value={ch.category} onChange={(e) => { const cs = [...form.challenges]; cs[i] = { ...cs[i], category: e.target.value as ChallengeCategory }; update('challenges', cs); }} className={INPUT_CLASS}>
              {CHALLENGE_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace('_', ' ')}</option>)}
            </select>
            <select value={ch.difficulty} onChange={(e) => { const cs = [...form.challenges]; cs[i] = { ...cs[i], difficulty: e.target.value as ChallengeDifficulty }; update('challenges', cs); }} className={INPUT_CLASS}>
              <option value="EASY">Easy</option><option value="MEDIUM">Medium</option><option value="HARD">Hard</option><option value="INSANE">Insane</option>
            </select>
            <input type="number" min={50} value={ch.basePoints} onChange={(e) => { const cs = [...form.challenges]; cs[i] = { ...cs[i], basePoints: Number(e.target.value) }; update('challenges', cs); }} placeholder="Points" className={INPUT_CLASS} />
          </div>
        </div>
      ))}
      <button type="button" onClick={() => update('challenges', [...form.challenges, { title: '', description: '', category: 'WEB', difficulty: 'EASY', basePoints: 100 }])} className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"><Plus className="size-4" /> Add Challenge</button>
    </Section>
  );
}

function QuizStep({ form, update }: StepProps) {
  return (
    <Section title="Question Bank" hint="Configure the quiz format. Questions are managed in the Quiz Manager after creation.">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Number of Questions"><input type="number" min={1} value={form.quizQuestionCount} onChange={(e) => update('quizQuestionCount', e.target.value ? Number(e.target.value) : '')} className={INPUT_CLASS} placeholder="10" /></Field>
        <Field label="Timer (minutes)" hint="Total time limit"><input type="number" min={1} value={form.quizTimerMinutes} onChange={(e) => update('quizTimerMinutes', e.target.value ? Number(e.target.value) : '')} className={INPUT_CLASS} placeholder="30" /></Field>
      </div>
    </Section>
  );
}

function DatasetStep({ form, update }: StepProps) {
  return (
    <Section title="Dataset" hint="Provide the dataset participants train their models on.">
      <div className="space-y-4">
        <Field label="Dataset URL"><input type="url" value={form.datasetUrl} onChange={(e) => update('datasetUrl', e.target.value)} className={INPUT_CLASS} placeholder="https://..." /></Field>
        <Field label="Dataset Notes"><textarea value={form.datasetNotes} onChange={(e) => update('datasetNotes', e.target.value)} rows={3} className={`${INPUT_CLASS} resize-none`} placeholder="Format, columns, evaluation metric…" /></Field>
      </div>
    </Section>
  );
}

function MentorStep({ form, update }: StepProps) {
  return (
    <Section title="Mentors" hint="Mentors participants can request guidance from.">
      <Field label="Mentor Emails" hint="Press Enter to add"><TagInput value={form.mentorEmails} onChange={(v) => update('mentorEmails', v)} placeholder="mentor@college.edu" /></Field>
    </Section>
  );
}

function CertificatesStep({ form, update }: StepProps) {
  return (
    <Section title="Certificates" hint="Auto-generate participation/winner certificates after the event.">
      <label className="flex items-center gap-2 cursor-pointer">
        <input type="checkbox" checked={form.certificateEnabled} onChange={(e) => update('certificateEnabled', e.target.checked)} className="size-4 rounded border-border accent-emerald-500" />
        <span className="text-sm text-foreground">Issue certificates to participants when the event completes</span>
      </label>
    </Section>
  );
}

function PrizesStep({ form, update }: StepProps) {
  return (
    <Section title="Prizes & Awards">
      <Field label="Total Prize Pool" hint="Displayed prominently. Blank if no cash prize.">
        <input type="text" value={form.prizePool} onChange={(e) => update('prizePool', e.target.value)} className={INPUT_CLASS} placeholder="$10,000" />
      </Field>
      <div className="mt-4 space-y-2">
        {form.prizes.map((p, i) => (
          <div key={i} className="grid grid-cols-[auto_1fr_1fr_auto] gap-2 items-start">
            <div className="flex size-9 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 text-sm font-bold mt-0.5">#{i + 1}</div>
            <input type="text" value={p.title} onChange={(e) => { const ps = [...form.prizes]; ps[i] = { ...ps[i], title: e.target.value }; update('prizes', ps); }} placeholder="First Place" className={INPUT_CLASS} />
            <input type="text" value={p.amount} onChange={(e) => { const ps = [...form.prizes]; ps[i] = { ...ps[i], amount: e.target.value }; update('prizes', ps); }} placeholder="$5,000" className={INPUT_CLASS} />
            <button type="button" onClick={() => update('prizes', form.prizes.filter((_, k) => k !== i))} disabled={form.prizes.length <= 1} className="flex size-9 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-red-400 hover:bg-red-500/10 mt-0.5 disabled:opacity-50"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => update('prizes', [...form.prizes, { rank: form.prizes.length + 1, title: '', amount: '' }])} className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"><Plus className="size-4" /> Add Prize Tier</button>
    </Section>
  );
}

function SponsorsStep({ form, update }: StepProps) {
  return (
    <Section title="Sponsors & Partners" hint="Optional. Recognize organizations supporting your event.">
      {form.sponsors.map((s, i) => (
        <div key={i} className="grid grid-cols-[1fr_140px_auto] gap-2 mb-2">
          <input type="text" value={s.name} onChange={(e) => { const ss = [...form.sponsors]; ss[i] = { ...ss[i], name: e.target.value }; update('sponsors', ss); }} placeholder="Sponsor name" className={INPUT_CLASS} />
          <select value={s.tier} onChange={(e) => { const ss = [...form.sponsors]; ss[i] = { ...ss[i], tier: e.target.value as SponsorDraft['tier'] }; update('sponsors', ss); }} className={INPUT_CLASS}>
            <option value="PLATINUM">Platinum</option><option value="GOLD">Gold</option><option value="SILVER">Silver</option><option value="BRONZE">Bronze</option><option value="COMMUNITY">Community</option>
          </select>
          <button type="button" onClick={() => update('sponsors', form.sponsors.filter((_, k) => k !== i))} className="flex size-10 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-red-400 hover:bg-red-500/10"><Trash2 className="size-4" /></button>
        </div>
      ))}
      <button type="button" onClick={() => update('sponsors', [...form.sponsors, { name: '', tier: 'BRONZE' }])} className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground hover:border-emerald-500/40 hover:text-emerald-300 transition-colors"><Plus className="size-4" /> Add Sponsor</button>
    </Section>
  );
}

function PublishStep({ form, update }: StepProps) {
  return (
    <Section title="Publish Settings" hint="Visibility and the announcement that fans out when you publish.">
      <Field label="Visibility" required>
        <div className="grid gap-2 sm:grid-cols-3">
          {(['PUBLIC', 'UNLISTED', 'PRIVATE'] as EventVisibility[]).map((v) => (
            <button key={v} type="button" onClick={() => update('visibility', v)}
              className={cn('rounded-lg border p-3 text-left transition-colors', form.visibility === v ? 'border-emerald-500/50 bg-emerald-500/10' : 'border-border bg-card hover:border-emerald-500/30')}>
              <p className="text-sm font-semibold text-foreground">{v}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {v === 'PUBLIC' && 'Listed on browse + landing'}
                {v === 'UNLISTED' && 'Direct link only'}
                {v === 'PRIVATE' && 'Invite token required'}
              </p>
            </button>
          ))}
        </div>
      </Field>
      <div className="mt-4 grid gap-4">
        <Field label="URL Slug (optional)" hint="Custom URL: /hackathon/{slug}">
          <input type="text" value={form.slug} onChange={(e) => update('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))} className={INPUT_CLASS} placeholder="ai-challenge-2025" />
        </Field>
        <Field label="Announcement Message" hint="Shown in the publish fanout notification + email.">
          <textarea value={form.publishMessage} onChange={(e) => update('publishMessage', e.target.value)} rows={3} className={`${INPUT_CLASS} resize-none`} placeholder="We're excited to announce our new event! Join us…" />
        </Field>
      </div>
      <div className="mt-5 rounded-lg border border-border/60 bg-black/30 p-4">
        <p className="text-sm font-semibold text-emerald-300">Notification fanout on publish</p>
        <p className="mt-1 text-xs text-slate-400 leading-relaxed">Publishing notifies opted-in users via in-app toast, browser push, and email. Skill-matched users get prioritized delivery.</p>
      </div>
    </Section>
  );
}

// ─── Module → step component map ──────────────────────────────────

export const STEP_COMPONENTS: Partial<Record<ModuleKey, React.ComponentType<StepProps>>> = {
  basics: BasicsStep,
  schedule: ScheduleStep,
  registration: RegistrationStep,
  team_management: TeamStep,
  project_submission: SubmissionStep,
  judging: JudgingStep,
  challenge_engine: ChallengeStep,
  quiz_engine: QuizStep,
  dataset_upload: DatasetStep,
  mentor_sessions: MentorStep,
  certificates: CertificatesStep,
  prizes: PrizesStep,
  sponsors: SponsorsStep,
  publish: PublishStep,
};
