import { api } from '@/lib/api';
import { loadMock, saveMock } from './mockStore';
import { mockSubmissions } from '@/lib/mock-data';
import type { Submission, SubmissionFormData } from '@/lib/types';

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK === 'true';
const KEY = 'submissions';

// localStorage-backed submission store, seeded once from mock data.
// Seed submissions belong to the AI Innovation Challenge (hack-1).
function load(): Record<string, Submission> {
  const seeded: Record<string, Submission> = {};
  for (const s of mockSubmissions) seeded[s.id] = { ...s, hackathonId: s.hackathonId ?? 'hack-1' };
  return loadMock<Record<string, Submission>>(KEY, seeded);
}
function save(store: Record<string, Submission>): void {
  saveMock(KEY, store);
}

export async function getSubmission(id: string): Promise<Submission> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const store = load();
    return store[id] ?? Object.values(store)[0];
  }
  return api.get<Submission>(`/submissions/${id}`);
}

export async function getTeamSubmission(teamId: string): Promise<Submission | null> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return Object.values(load()).find((s) => s.teamId === teamId) ?? null;
  }
  return api.get<Submission | null>(`/submissions/team/${teamId}`);
}

/** All submissions for an event (drafts + finalized). Callers filter as needed. */
export async function getSubmissionsByHackathon(hackathonId: string): Promise<Submission[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return Object.values(load()).filter((s) => s.hackathonId === hackathonId);
  }
  return api.get<Submission[]>(`/hackathons/${hackathonId}/submissions`);
}

/** Every submission in the store (used by the judge dashboard + leaderboard). */
export async function getAllSubmissions(): Promise<Submission[]> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    return Object.values(load());
  }
  return api.get<Submission[]>('/submissions');
}

export async function createSubmission(teamId: string, data: SubmissionFormData, hackathonId?: string): Promise<Submission> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 400));
    const store = load();
    const id = `sub-${Date.now()}`;
    const now = new Date().toISOString();
    const sub: Submission = {
      id,
      teamId,
      hackathonId,
      projectTitle: data.projectTitle,
      description: data.description,
      githubLink: data.githubLink,
      demoVideoUrl: data.demoVideoUrl,
      techStack: data.techStack ?? [],
      isLocked: false,
      isDraft: data.isDraft ?? true,
      files: [],
      createdAt: now,
      updatedAt: now,
    };
    store[id] = sub;
    save(store);
    return sub;
  }
  return api.post<Submission>('/submissions', { teamId, hackathonId, ...data });
}

export async function updateSubmission(id: string, data: Partial<SubmissionFormData & { isDraft: boolean }>): Promise<Submission> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const store = load();
    const existing = store[id] ?? Object.values(store)[0];
    const updated: Submission = { ...existing, ...data, id, updatedAt: new Date().toISOString() };
    store[id] = updated;
    save(store);
    return updated;
  }
  return api.put<Submission>(`/submissions/${id}`, data);
}

export async function finalizeSubmission(id: string): Promise<Submission> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    const store = load();
    const existing = store[id] ?? Object.values(store)[0];
    const updated: Submission = { ...existing, id, isDraft: false, submittedAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
    store[id] = updated;
    save(store);
    return updated;
  }
  return api.patch<Submission>(`/submissions/${id}/finalize`, {});
}

export async function setSubmissionLock(id: string, isLocked: boolean): Promise<Submission> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 200));
    const store = load();
    const existing = store[id];
    if (existing) {
      store[id] = { ...existing, isLocked, updatedAt: new Date().toISOString() };
      save(store);
      return store[id];
    }
    return Object.values(store)[0];
  }
  return api.post<Submission>(`/submissions/${id}/lock`, { isLocked });
}

export async function getUploadSignedUrl(fileName: string, fileType: string): Promise<{ url: string; key: string }> {
  if (USE_MOCK) {
    await new Promise((r) => setTimeout(r, 300));
    return { url: 'https://mock-upload.example.com/upload', key: `files/${Date.now()}-${fileName}` };
  }
  return api.post<{ url: string; key: string }>('/upload/signed-url', { fileName, fileType });
}

// ── Real uploads (Stage 9) ─────────────────────────────────────────
export interface FileRef {
  id: string;
  name: string;
  storedName: string;
  scope: string;
  size: number;
  mimeType: string;
  url: string;
  uploadedAt: string;
}

/** Upload a single file to a scope bucket; returns the server-side FileRef. */
export async function uploadFile(file: File, scope = 'submission'): Promise<FileRef> {
  return api.upload<FileRef>(`/upload/${encodeURIComponent(scope)}`, file);
}

/** Attach a previously-uploaded file ref to a submission. Backend validates lifecycle + lock state. */
export async function attachFileToSubmission(submissionId: string, fileRef: FileRef): Promise<Submission> {
  return api.post<Submission>(`/submissions/${submissionId}/files`, { fileRef });
}

/** Remove a file from a submission (also unlinks the file on disk). */
export async function detachFileFromSubmission(submissionId: string, fileId: string): Promise<Submission> {
  return api.delete<Submission>(`/submissions/${submissionId}/files/${fileId}`);
}
