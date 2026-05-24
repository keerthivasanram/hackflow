/**
 * Email service — Nodemailer over Gmail SMTP.
 *
 * Sender: keerthiv691@gmail.com  (set via SMTP_USER in .env)
 * Auth:   Gmail App Password      (set via SMTP_PASS in .env)
 *
 * How to generate an App Password:
 *   1. Go to myaccount.google.com → Security → 2-Step Verification (enable if off)
 *   2. Search "App passwords" → create one for "Mail / Windows Computer"
 *   3. Paste the 16-char password into SMTP_PASS in .env
 */

const nodemailer = require('nodemailer');
const config     = require('../config/env');

// ── Transporter ────────────────────────────────────────────────────

let _transporter = null;

function getTransporter() {
    if (_transporter) return _transporter;

    _transporter = nodemailer.createTransport({
        host:   config.smtp.host   || 'smtp.gmail.com',
        port:   Number(config.smtp.port) || 587,
        secure: Number(config.smtp.port) === 465, // true for 465, STARTTLS for 587
        auth: {
            user: config.smtp.user,
            pass: config.smtp.pass,
        },
        tls: {
            rejectUnauthorized: false, // allow self-signed in dev
        },
    });

    return _transporter;
}

// ── Core send helper ───────────────────────────────────────────────

async function sendMail({ to, subject, html, text }) {
    const transporter = getTransporter();

    const info = await transporter.sendMail({
        from: `"HackFlow" <${config.smtp.from}>`,
        to,
        subject,
        html,
        text: text || html.replace(/<[^>]+>/g, ''), // fallback plain-text
    });

    return info;
}

// ── Role-invite email ──────────────────────────────────────────────

async function sendRoleInviteEmail({ toEmail, toName, role, invitedBy, inviteLink }) {
    const rolePretty = role.charAt(0) + role.slice(1).toLowerCase(); // e.g. "Admin"

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>You've been invited to HackFlow</title>
  <style>
    body { margin:0; padding:0; background:#09090b; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; color:#e4e4e7; }
    .wrapper { max-width:540px; margin:40px auto; background:#111113; border:1px solid #27272a; border-radius:10px; overflow:hidden; }
    .header { background:linear-gradient(135deg,#064e3b 0%,#065f46 100%); padding:32px 36px; }
    .header-logo { font-size:22px; font-weight:800; color:#fff; letter-spacing:-0.5px; }
    .header-logo span { color:#34d399; }
    .body { padding:32px 36px; }
    .greeting { font-size:20px; font-weight:700; color:#f4f4f5; margin-bottom:8px; }
    .para { font-size:14px; color:#a1a1aa; line-height:1.7; margin-bottom:16px; }
    .role-chip { display:inline-block; background:#064e3b; color:#34d399; border:1px solid #065f46; border-radius:6px; padding:4px 12px; font-size:13px; font-weight:600; margin-bottom:20px; }
    .cta { display:block; width:fit-content; background:#10b981; color:#fff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px; margin:0 auto 28px; text-align:center; }
    .divider { border:none; border-top:1px solid #27272a; margin:24px 0; }
    .meta { font-size:12px; color:#52525b; line-height:1.6; }
    .footer { padding:20px 36px; background:#0c0c0e; border-top:1px solid #1c1c1e; font-size:11px; color:#3f3f46; text-align:center; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <div class="header-logo">Hack<span>Flow</span></div>
    </div>
    <div class="body">
      <p class="greeting">Hey ${toName || 'there'} 👋</p>
      <p class="para">
        <strong style="color:#f4f4f5">${invitedBy}</strong> has invited you to join
        <strong style="color:#f4f4f5">HackFlow</strong> with the following role:
      </p>
      <div class="role-chip">${rolePretty}</div>
      <p class="para">
        Click the button below to accept your invitation and set up your account.
        This link expires in <strong style="color:#f4f4f5">48 hours</strong>.
      </p>
      <a href="${inviteLink}" class="cta">Accept Invitation →</a>
      <hr class="divider" />
      <p class="meta">
        If you weren't expecting this invitation, you can safely ignore this email.<br />
        If you have questions, reply to this email or contact
        <a href="mailto:${config.smtp.from}" style="color:#34d399">${config.smtp.from}</a>.
      </p>
    </div>
    <div class="footer">
      © ${new Date().getFullYear()} HackFlow · Sent from ${config.smtp.from}
    </div>
  </div>
</body>
</html>
    `.trim();

    return sendMail({
        to:      toEmail,
        subject: `You've been invited to HackFlow as ${rolePretty}`,
        html,
    });
}

// ── Verification email ─────────────────────────────────────────────

async function sendVerificationEmail({ toEmail, toName, verifyLink }) {
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Verify your HackFlow account</title>
  <style>
    body { margin:0; padding:0; background:#09090b; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; color:#e4e4e7; }
    .wrapper { max-width:540px; margin:40px auto; background:#111113; border:1px solid #27272a; border-radius:10px; overflow:hidden; }
    .header { background:linear-gradient(135deg,#064e3b 0%,#065f46 100%); padding:32px 36px; }
    .header-logo { font-size:22px; font-weight:800; color:#fff; letter-spacing:-0.5px; }
    .header-logo span { color:#34d399; }
    .body { padding:32px 36px; }
    .greeting { font-size:20px; font-weight:700; color:#f4f4f5; margin-bottom:8px; }
    .para { font-size:14px; color:#a1a1aa; line-height:1.7; margin-bottom:16px; }
    .cta { display:block; width:fit-content; background:#10b981; color:#fff; font-size:14px; font-weight:700; text-decoration:none; padding:12px 28px; border-radius:8px; margin:0 auto 28px; text-align:center; }
    .divider { border:none; border-top:1px solid #27272a; margin:24px 0; }
    .meta { font-size:12px; color:#52525b; line-height:1.6; }
    .footer { padding:20px 36px; background:#0c0c0e; border-top:1px solid #1c1c1e; font-size:11px; color:#3f3f46; text-align:center; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <div class="header-logo">Hack<span>Flow</span></div>
    </div>
    <div class="body">
      <p class="greeting">Welcome, ${toName || 'there'}!</p>
      <p class="para">Thanks for signing up to HackFlow. Click below to verify your email address.</p>
      <a href="${verifyLink}" class="cta">Verify Email →</a>
      <hr class="divider" />
      <p class="meta">If you didn't create an account, you can ignore this email.</p>
    </div>
    <div class="footer">
      © ${new Date().getFullYear()} HackFlow · Sent from ${config.smtp.from}
    </div>
  </div>
</body>
</html>
    `.trim();

    return sendMail({
        to:      toEmail,
        subject: 'Verify your HackFlow account',
        html,
    });
}

module.exports = { sendMail, sendRoleInviteEmail, sendVerificationEmail };
