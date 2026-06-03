'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Edit2, Trophy, Users, FileText, GraduationCap, Building2 } from 'lucide-react';

function GithubIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.16c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.7 0-1.26.45-2.28 1.19-3.08-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11 11 0 0 1 5.79 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.77.11 3.06.74.8 1.19 1.82 1.19 3.08 0 4.43-2.69 5.41-5.25 5.69.41.36.78 1.07.78 2.15v3.19c0 .31.21.68.8.56C20.21 21.38 23.5 17.07 23.5 12 23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  );
}

function LinkedinIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.03-1.85-3.03-1.86 0-2.14 1.45-2.14 2.94v5.66H9.36V9h3.4v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zm1.78 13.02H3.55V9h3.57v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}
import { BrowseShell } from '@/components/layout/BrowseShell';
import { PageHeader } from '@/components/common/PageHeader';
import { LoadingState } from '@/components/common/LoadingState';
import { AvatarWithFallback } from '@/components/common/AvatarWithFallback';
import { RoleBadge } from '@/components/common/RoleBadge';
import { getUserById } from '@/lib/services/auth.service';
import { useAuthStore } from '@/store/authStore';
import type { User } from '@/lib/types';

interface Props { params: Promise<{ id: string }> }

export default function ProfilePage({ params }: Props) {
  const { id } = use(params);
  const { user: currentUser } = useAuthStore();
  const [profile, setProfile] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const u = await getUserById(id);
        setProfile(u);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <BrowseShell><LoadingState variant="page" /></BrowseShell>;
  if (!profile) return null;

  const isOwn = currentUser?.id === id;

  const stats = [
    { icon: Trophy, label: 'Hackathons', value: '3' },
    { icon: Users, label: 'Teams', value: '1' },
    { icon: FileText, label: 'Submissions', value: '1' },
  ];

  return (
    <BrowseShell>
      <PageHeader
        title="Profile"
        breadcrumbs={[{ label: 'Profile' }]}
        actions={
          isOwn ? (
            <Link
              href="/settings"
              className="flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted transition-colors"
            >
              <Edit2 className="size-4" /> Edit Profile
            </Link>
          ) : undefined
        }
      />

      <div className="max-w-2xl space-y-5">
        {/* Profile header card */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex items-start gap-5">
            <AvatarWithFallback name={profile.name} avatarUrl={profile.avatarUrl} size="lg" />
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <h1 className="text-xl font-bold text-foreground">{profile.name}</h1>
                  <RoleBadge role={profile.role} className="mt-1" />
                </div>
                <div className="flex items-center gap-2">
                  {profile.githubUrl && (
                    <a
                      href={profile.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                      <GithubIcon className="size-4" />
                    </a>
                  )}
                  {profile.linkedinUrl && (
                    <a
                      href={profile.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                    >
                      <LinkedinIcon className="size-4" />
                    </a>
                  )}
                </div>
              </div>
              {profile.bio && (
                <p className="mt-3 text-sm text-muted-foreground leading-relaxed">{profile.bio}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
                {profile.college && (
                  <span className="flex items-center gap-1.5">
                    <GraduationCap className="size-3.5" />{profile.college}
                  </span>
                )}
                {profile.company && (
                  <span className="flex items-center gap-1.5">
                    <Building2 className="size-3.5" />{profile.company}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-xl border border-border bg-card p-4 text-center">
              <div className="flex size-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 mx-auto mb-2">
                <Icon className="size-4" />
              </div>
              <p className="text-xl font-bold text-foreground">{value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
            </div>
          ))}
        </div>

        {/* Skills */}
        {profile.skills && profile.skills.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold text-foreground mb-3">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((skill) => (
                <span key={skill} className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Member since */}
        <div className="rounded-xl border border-border bg-card px-5 py-4">
          <p className="text-xs text-muted-foreground">
            Member since {new Date(profile.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' })}
          </p>
        </div>
      </div>
    </BrowseShell>
  );
}
