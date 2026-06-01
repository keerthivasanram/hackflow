import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/notify/org-request
 * Notifies platform admins that a new organization request arrived.
 * In mock mode this just logs server-side (a real backend would email/queue).
 */
export async function POST(req: NextRequest) {
  let body: { orgName?: string; contactEmail?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  // Server-side log only — no email config needed in mock.
  console.log(`[org-request] New request from "${body.orgName}" (${body.contactEmail})`);
  return NextResponse.json({ ok: true });
}
