import { NextRequest, NextResponse } from 'next/server';
import { validateFlag } from '@/lib/server/ctf-store';

/**
 * POST /api/challenges/:challengeId/submit
 * Body: { flag: string, userId?: string }
 *
 * Server-side flag validation. The submitted flag is hashed and compared
 * server-side; the response NEVER contains the flag or its hash — only a
 * boolean result and awarded points.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ challengeId: string }> },
) {
  const { challengeId } = await params;

  let body: { flag?: string; userId?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ isCorrect: false, message: 'Invalid request body.' }, { status: 400 });
  }

  const flag = (body.flag ?? '').toString();
  if (!flag) {
    return NextResponse.json({ isCorrect: false, message: 'No flag provided.' }, { status: 400 });
  }

  // In mock mode the userId comes from the client; the real backend derives it
  // from the authenticated session/JWT instead of trusting the body.
  const userId = body.userId || 'anon';

  const result = validateFlag(challengeId, userId, flag);

  const status = result.rateLimited ? 429 : 200;
  return NextResponse.json(result, { status });
}
