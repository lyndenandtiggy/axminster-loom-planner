import { cookies } from 'next/headers';
import { NextRequest } from 'next/server';
import {
  SESSION_COOKIE,
  createSessionToken,
  isPinConfigured,
  sessionCookieOptions,
  verifyPin,
  verifySessionToken,
} from '@/lib/auth/session';
import { pinNotConfiguredResponse } from '@/lib/auth/require-session';

export async function GET() {
  if (!isPinConfigured()) {
    return pinNotConfiguredResponse();
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  return Response.json({
    configured: true,
    unlocked: verifySessionToken(token),
  });
}

export async function POST(request: NextRequest) {
  if (!isPinConfigured()) {
    return pinNotConfiguredResponse();
  }

  let pin = '';
  try {
    const body = (await request.json()) as { pin?: unknown };
    pin = typeof body.pin === 'string' ? body.pin : '';
  } catch {
    return Response.json({ error: 'Invalid request' }, { status: 400 });
  }

  if (!verifyPin(pin)) {
    return Response.json({ error: 'Incorrect PIN' }, { status: 401 });
  }

  const token = createSessionToken();
  if (!token) {
    return pinNotConfiguredResponse();
  }

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, sessionCookieOptions());

  return Response.json({ unlocked: true });
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, '', {
    ...sessionCookieOptions(),
    maxAge: 0,
  });
  return Response.json({ unlocked: false });
}
