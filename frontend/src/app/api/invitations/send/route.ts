import { NextRequest, NextResponse } from 'next/server';
import { sendEmail, inviteEmailHtml } from '@/lib/server/email';

/**
 * POST /api/invitations/send
 *
 * Sends a role-invite email that appears to come FROM the inviting admin
 * (From display name + Reply-To set to their email).
 *
 * Body fields:
 *   email           — recipient address
 *   inviteLink      — accept URL
 *   kind            — ORG_ADMIN | MEMBER
 *   institutionName — org name
 *   roleName        — display name of role being granted
 *   roleKey         — system key (e.g. FACULTY_JUDGE)
 *   roleDesc        — short description of the role
 *   invitedByName   — admin's display name
 *   invitedByEmail  — admin's login email  ← used as Reply-To
 *   invitedByRole   — admin's own role name (shown in email)
 */
export async function POST(req: NextRequest) {
  let body: {
    email?:           string;
    inviteLink?:      string;
    kind?:            string;
    institutionName?: string;
    roleName?:        string;
    roleKey?:         string;
    roleDesc?:        string;
    invitedByName?:   string;
    invitedByEmail?:  string;
    invitedByRole?:   string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (!body.email || !body.inviteLink) {
    return NextResponse.json({ ok: false, error: 'email and inviteLink required' }, { status: 400 });
  }

  const org     = body.institutionName ?? 'HackFlow';
  const subject = `${body.invitedByName ?? 'Someone'} invited you to join ${org} on HackFlow`;

  const html = inviteEmailHtml({
    institutionName: body.institutionName,
    roleName:        body.roleName,
    roleKey:         body.roleKey,
    roleDesc:        body.roleDesc,
    inviteLink:      body.inviteLink,
    invitedByName:   body.invitedByName,
    invitedByEmail:  body.invitedByEmail,
    invitedByRole:   body.invitedByRole,
  });

  const { delivered } = await sendEmail({
    to:          body.email,
    subject,
    html,
    replyTo:     body.invitedByEmail,   // replies go to the admin
    fromName:    body.invitedByName,    // "Admin Name via HackFlow <...>"
  });

  console.log(`[invitation] ${body.kind ?? 'MEMBER'} invite → ${body.email} (${delivered}) from ${body.invitedByEmail}`);
  return NextResponse.json({ ok: true, delivered, inviteLink: body.inviteLink });
}
