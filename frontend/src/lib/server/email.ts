/**
 * Server-side email sender — Gmail SMTP via Nodemailer.
 *
 * SENDER:  keerthiv691@gmail.com  (platform mailer, set in .env.local)
 * FROM:    "Admin Name via HackFlow <keerthiv691@gmail.com>"
 * REPLY-TO: admin's own login email  → replies go straight to them
 *
 * Required .env.local keys:
 *   SMTP_HOST=smtp.gmail.com
 *   SMTP_PORT=587
 *   SMTP_USER=keerthiv691@gmail.com
 *   SMTP_PASS=<16-char Gmail App Password>
 *   EMAIL_FROM=keerthiv691@gmail.com
 *
 * Get App Password:
 *   myaccount.google.com → Security → 2-Step Verification → App passwords
 *
 * Falls back to console-mock when SMTP_PASS is not set.
 */

import nodemailer from 'nodemailer';

// ── Role descriptions — shown in the email body ────────────────────
const ROLE_DESCRIPTIONS: Record<string, { headline: string; bullets: string[] }> = {
  INSTITUTION_HOD: {
    headline: 'Head of Department — full institution control',
    bullets: [
      'Manage all users and assign roles across the institution',
      'Create, publish and oversee all hackathon events',
      'Access institution-wide analytics and reports',
      'Configure institution settings, domain and branding',
    ],
  },
  COORDINATOR: {
    headline: 'Department Coordinator — run events end-to-end',
    bullets: [
      'Create and manage hackathon events under your HOD',
      'Approve / reject team registrations and manage waitlists',
      'Post announcements and assign judges',
      'View event-level analytics and export team data',
    ],
  },
  STAFF: {
    headline: 'Staff — day-to-day operations',
    bullets: [
      'Review and approve team registrations',
      'Manage waitlists and bulk-approve participants',
      'Post event announcements',
      'Access event reports',
    ],
  },
  FACULTY_JUDGE: {
    headline: 'Judge — evaluate and score project submissions',
    bullets: [
      'Score teams on Innovation, Technical depth, UI/UX and more',
      'View all submissions and provide written feedback',
      'Optionally self-assign to additional events',
    ],
  },
  MENTOR: {
    headline: 'Mentor — guide teams through the hackathon',
    bullets: [
      'Get matched with teams who need guidance',
      'Accept or decline session requests from teams',
    ],
  },
  PARTICIPANT: {
    headline: 'Participant — build, compete and win',
    bullets: [
      'Browse and register for hackathon events',
      'Create or join a team',
      'Submit your project and track scores on the leaderboard',
    ],
  },
  SPONSOR: {
    headline: 'Sponsor — follow the action',
    bullets: [
      'View-only access to event pages and results',
      'See team submissions and leaderboard rankings',
    ],
  },
};

function getRoleInfo(roleKey?: string, roleName?: string, roleDesc?: string) {
  const preset = roleKey ? ROLE_DESCRIPTIONS[roleKey] : undefined;
  return {
    headline: preset?.headline ?? roleDesc ?? `You have been granted the ${roleName ?? 'Member'} role`,
    bullets:  preset?.bullets  ?? [],
  };
}

// ── Nodemailer transporter (singleton) ────────────────────────────

let _transporter: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransporter() {
  if (_transporter) return _transporter;
  const pass = process.env.SMTP_PASS;
  if (!pass) return null;

  _transporter = nodemailer.createTransport({
    host:   process.env.SMTP_HOST ?? 'smtp.gmail.com',
    port:   Number(process.env.SMTP_PORT ?? 587),
    secure: Number(process.env.SMTP_PORT ?? 587) === 465,
    auth: {
      user: process.env.SMTP_USER ?? process.env.EMAIL_FROM,
      pass,
    },
    tls: { rejectUnauthorized: false },
  });

  return _transporter;
}

// ── Core send ──────────────────────────────────────────────────────

export interface SendEmailInput {
  to:        string;
  subject:   string;
  html:      string;
  replyTo?:  string;   // admin's own email — replies go to them
  fromName?: string;   // "Admin Name" → From: "Admin Name via HackFlow <...>"
}

export async function sendEmail({
  to, subject, html, replyTo, fromName,
}: SendEmailInput): Promise<{ delivered: 'email' | 'mock' }> {
  const platformEmail = process.env.EMAIL_FROM ?? 'keerthiv691@gmail.com';
  const displayFrom   = fromName
    ? `"${fromName} via HackFlow" <${platformEmail}>`
    : `"HackFlow" <${platformEmail}>`;

  const transporter = getTransporter();

  if (!transporter) {
    console.log(`\n[email:mock] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
    console.log(`  To:       ${to}`);
    console.log(`  From:     ${displayFrom}`);
    console.log(`  Reply-To: ${replyTo ?? '—'}`);
    console.log(`  Subject:  ${subject}`);
    console.log(`[email:mock] (Add SMTP_PASS to .env.local to send real emails)`);
    console.log(`[email:mock] ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n`);
    return { delivered: 'mock' };
  }

  try {
    const mailOptions: Record<string, unknown> = {
      from:    displayFrom,
      to,
      subject,
      html,
      text: html.replace(/<[^>]+>/g, ''),
    };
    if (replyTo) mailOptions['replyTo'] = replyTo;

    await transporter.sendMail(mailOptions);
    console.log(`[email] ✓ sent → ${to}  (reply-to: ${replyTo ?? '—'})`);
    return { delivered: 'email' };
  } catch (err) {
    console.error('[email] ✗ Gmail SMTP error:', err);
    return { delivered: 'mock' };
  }
}

// ── Invite email template ──────────────────────────────────────────

export function inviteEmailHtml(opts: {
  institutionName?: string;
  roleName?:        string;
  roleKey?:         string;
  roleDesc?:        string;
  inviteLink:       string;
  invitedByName?:   string;
  invitedByEmail?:  string;
  invitedByRole?:   string;
}): string {
  const org      = opts.institutionName ?? 'HackFlow';
  const role     = opts.roleName ?? 'Member';
  const inviter  = opts.invitedByName ?? 'A HackFlow admin';
  const roleInfo = getRoleInfo(opts.roleKey, opts.roleName, opts.roleDesc);
  const year     = new Date().getFullYear();
  const loginUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

  // Bullet list HTML
  const bulletHtml = roleInfo.bullets.length > 0
    ? `<ul style="margin:10px 0 0;padding-left:20px;color:#a1a1aa;font-size:13px;line-height:1.8">
        ${roleInfo.bullets.map((b) => `<li>${b}</li>`).join('\n        ')}
       </ul>`
    : '';

  // Inviter role chip
  const inviterRoleChip = opts.invitedByRole
    ? `<span style="display:inline-block;background:#1c1c1e;border:1px solid #27272a;border-radius:4px;padding:1px 8px;font-size:11px;color:#71717a;margin-left:6px">${opts.invitedByRole}</span>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1.0"/>
  <title>You've been invited to ${org}</title>
</head>
<body style="margin:0;padding:0;background:#09090b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#e4e4e7">

  <div style="max-width:560px;margin:36px auto;background:#111113;border:1px solid #27272a;border-radius:12px;overflow:hidden">

    <!-- ── Header ───────────────────────────────────────────────── -->
    <div style="background:linear-gradient(135deg,#064e3b 0%,#065f46 100%);padding:26px 36px">
      <span style="font-size:20px;font-weight:800;color:#fff;letter-spacing:-0.5px">
        Hack<span style="color:#34d399">Flow</span>
      </span>
      <p style="margin:6px 0 0;font-size:12px;color:#6ee7b7;letter-spacing:.06em;text-transform:uppercase">
        Role Invitation
      </p>
    </div>

    <!-- ── Body ─────────────────────────────────────────────────── -->
    <div style="padding:32px 36px">

      <!-- Greeting -->
      <p style="font-size:21px;font-weight:700;color:#f4f4f5;margin:0 0 6px">
        You've been invited! 🎉
      </p>
      <p style="font-size:14px;color:#a1a1aa;line-height:1.7;margin:0 0 24px">
        You've been invited to join <strong style="color:#f4f4f5">${org}</strong> on HackFlow.
      </p>

      <!-- ── Who invited you card ─────────────────────────────── -->
      <div style="background:#0c0c0e;border:1px solid #27272a;border-radius:8px;padding:16px 18px;margin-bottom:20px">
        <p style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#52525b;margin:0 0 10px">Invited by</p>
        <div style="display:flex;align-items:center;gap:12px">
          <!-- Avatar initial -->
          <div style="width:40px;height:40px;border-radius:50%;background:#064e3b;border:2px solid #065f46;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:700;color:#34d399;flex-shrink:0;text-align:center;line-height:40px">
            ${inviter.charAt(0).toUpperCase()}
          </div>
          <div>
            <p style="margin:0;font-size:14px;font-weight:700;color:#f4f4f5">
              ${inviter}${inviterRoleChip}
            </p>
            ${opts.invitedByEmail
              ? `<p style="margin:3px 0 0;font-size:12px;color:#52525b">${opts.invitedByEmail}</p>`
              : ''}
            <p style="margin:3px 0 0;font-size:11px;color:#3f3f46">${org}</p>
          </div>
        </div>
      </div>

      <!-- ── Role granted card ────────────────────────────────── -->
      <div style="background:#051f12;border:1px solid #064e3b;border-radius:8px;padding:16px 18px;margin-bottom:24px">
        <p style="font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:#065f46;margin:0 0 8px">Your Role</p>
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
          <span style="background:#064e3b;color:#34d399;border:1px solid #065f46;border-radius:6px;padding:4px 14px;font-size:14px;font-weight:700">
            ${role}
          </span>
        </div>
        <p style="margin:0;font-size:13px;color:#a1a1aa;line-height:1.6">
          ${roleInfo.headline}
        </p>
        ${bulletHtml}
      </div>

      <!-- ── CTA button ────────────────────────────────────────── -->
      <div style="text-align:center;margin-bottom:28px">
        <a href="${opts.inviteLink}"
           style="display:inline-block;background:#10b981;color:#fff;font-size:15px;font-weight:700;text-decoration:none;padding:14px 36px;border-radius:8px;letter-spacing:.01em">
          Accept Invitation &rarr;
        </a>
        <p style="margin:10px 0 0;font-size:11px;color:#52525b">
          This link expires in 7 days.
        </p>
      </div>

      <!-- ── Step-by-step instructions ────────────────────────── -->
      <div style="background:#0c0c0e;border:1px solid #1c1c1e;border-radius:8px;padding:18px 20px;margin-bottom:24px">
        <p style="font-size:11px;letter-spacing:.07em;text-transform:uppercase;color:#52525b;margin:0 0 14px">
          How to get started
        </p>
        ${[
          ['1', 'Click "Accept Invitation"', 'Opens a secure sign-up page pre-linked to your invite.'],
          ['2', 'Create your account', 'Choose a username and set a strong password.'],
          ['3', 'Log in to HackFlow', `Visit <a href="${loginUrl}/login" style="color:#34d399;text-decoration:none">${loginUrl}/login</a> anytime.`],
          ['4', 'Explore your dashboard', `Your <strong style="color:#f4f4f5">${role}</strong> role and permissions will be active immediately.`],
        ].map(([num, title, desc]) => `
          <div style="display:flex;gap:14px;margin-bottom:12px;align-items:flex-start">
            <div style="width:24px;height:24px;border-radius:50%;background:#064e3b;border:1px solid #065f46;text-align:center;line-height:24px;font-size:11px;font-weight:700;color:#34d399;flex-shrink:0">
              ${num}
            </div>
            <div>
              <p style="margin:0;font-size:13px;font-weight:600;color:#d4d4d8">${title}</p>
              <p style="margin:3px 0 0;font-size:12px;color:#71717a;line-height:1.5">${desc}</p>
            </div>
          </div>
        `).join('')}
      </div>

      <!-- Divider -->
      <hr style="border:none;border-top:1px solid #1c1c1e;margin:0 0 20px"/>

      <!-- Footer note -->
      <p style="font-size:12px;color:#3f3f46;line-height:1.6;margin:0">
        If you weren't expecting this invitation, you can safely ignore this email — no account will be created.<br/>
        Questions? Reply to this email and your message will reach
        <strong style="color:#52525b">${inviter}</strong>
        ${opts.invitedByEmail ? `at <a href="mailto:${opts.invitedByEmail}" style="color:#34d399;text-decoration:none">${opts.invitedByEmail}</a>` : ''}.
      </p>
      <p style="font-size:11px;color:#27272a;margin:14px 0 0;word-break:break-all">
        Or paste: ${opts.inviteLink}
      </p>
    </div>

    <!-- ── Footer ────────────────────────────────────────────────── -->
    <div style="padding:14px 36px;background:#0a0a0a;border-top:1px solid #1c1c1e;font-size:11px;color:#3f3f46;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px">
      <span>© ${year} HackFlow</span>
      <span>Sent on behalf of ${inviter} · via keerthiv691@gmail.com</span>
    </div>

  </div>
</body>
</html>`.trim();
}
