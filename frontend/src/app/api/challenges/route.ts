import { NextRequest, NextResponse } from 'next/server';
import { setChallengeFlag } from '@/lib/server/ctf-store';

/**
 * POST /api/challenges
 * Body: { id, flag, basePoints, ...metadata }
 *
 * Admin challenge create/update. The plaintext flag is hashed server-side and
 * stored only as a hash — it is NEVER persisted or echoed back to the client.
 * The response returns the saved metadata WITHOUT the flag.
 */
export async function POST(req: NextRequest) {
  let body: {
    id?: string; title?: string; flag?: string; basePoints?: number;
    category?: string; difficulty?: string; description?: string; attachmentUrl?: string;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: 'Invalid body.' }, { status: 400 });
  }

  const { flag, ...rest } = body;
  const id = rest.id;
  const basePoints = rest.basePoints ?? 100;

  if (!id || !flag) {
    return NextResponse.json({ ok: false, message: 'id and flag are required.' }, { status: 400 });
  }

  // Hash + store server-side. Plaintext flag is discarded after hashing.
  setChallengeFlag(id, flag, basePoints);

  // Echo back metadata only — never the flag.
  const { ...meta } = rest;
  return NextResponse.json({ ok: true, challenge: meta }, { status: 201 });
}
