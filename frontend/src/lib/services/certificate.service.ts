// Certificates — Phase 6. Bundles template editing, eligibility preview,
// issuance, "my certificates", and the public verification endpoint.

import { api } from '@/lib/api';

export type CertificateKind = 'WINNER' | 'PARTICIPATION' | 'JUDGE' | 'ORGANIZER';

export interface CertificateTemplate {
  id?: string;
  hackathonId: string;
  headline: string;
  bodyTemplate: string;
  signatoryName?: string;
  signatoryTitle?: string;
  accentColor: string;
  logoUrl?: string;
  bodyByKind?: Partial<Record<CertificateKind, string>>;
}

export interface EligibleRecipient {
  userId: string;
  name?: string;
  email?: string;
  kind: CertificateKind;
  rank?: number;
  teamName?: string;
  projectTitle?: string;
}

export interface IssuedCertificate {
  id: string;
  hackathonId: string;
  hackathonTitle?: string;
  recipientUserId: string;
  recipientName?: string;
  recipientEmail?: string;
  kind: CertificateKind;
  rank?: number;
  projectTitle?: string;
  teamName?: string;
  bodyText: string;
  signatoryName?: string;
  signatoryTitle?: string;
  accentColor?: string;
  verificationCode: string;
  issuedAt: string;
  revoked?: boolean;
}

export interface VerifiedCertificate {
  code: string;
  issuedAt: string;
  recipientName?: string;
  kind: CertificateKind;
  rank?: number;
  hackathonTitle?: string;
  teamName?: string;
  projectTitle?: string;
  bodyText: string;
  signatoryName?: string;
  signatoryTitle?: string;
  accentColor?: string;
  verified: true;
}

// Template
export const getCertificateTemplate = (hackathonId: string) =>
  api.get<CertificateTemplate | null>(`/hackathons/${hackathonId}/certificate-template`);

export const updateCertificateTemplate = (hackathonId: string, payload: Partial<CertificateTemplate>) =>
  api.put<CertificateTemplate>(`/hackathons/${hackathonId}/certificate-template`, payload);

// Eligibility + issuance
export const previewEligibleRecipients = (hackathonId: string) =>
  api.get<EligibleRecipient[]>(`/hackathons/${hackathonId}/certificates/preview`);

export const issueCertificates = (hackathonId: string, dryRun = false) =>
  api.post<{ issuedCount: number; certificates: IssuedCertificate[] } | { eligible: EligibleRecipient[]; toIssueCount: number; alreadyIssued: number }>(
    `/hackathons/${hackathonId}/certificates/issue`,
    { dryRun },
  );

// Reads
export const listCertificatesForEvent = (hackathonId: string) =>
  api.get<IssuedCertificate[]>(`/hackathons/${hackathonId}/certificates`);

export const listMyCertificates = () =>
  api.get<IssuedCertificate[]>('/certificates/mine');

// PUBLIC — no auth required.
export const verifyCertificate = (code: string) =>
  api.get<VerifiedCertificate>(`/certificates/verify/${encodeURIComponent(code)}`, { auth: false });

export const revokeCertificate = (id: string, reason?: string) =>
  api.post<{ ok: true }>(`/certificates/${id}/revoke`, { reason });
