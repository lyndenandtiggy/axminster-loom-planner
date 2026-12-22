import { NextRequest } from 'next/server';
import {
  SESSION_COOKIE,
  isPinConfigured,
  verifySessionToken,
} from '@/lib/auth/session';

export function unauthorizedResponse() {
  return Response.json({ error: 'Unauthorized' }, { status: 401 });
}

export function pinNotConfiguredResponse() {
  return Response.json(
    {
      error:
        'PIN authentication is not configured. Set the LOOM_PLANNER_PIN environment variable.',
    },
    { status: 503 }
  );
}

export function requireSession(request: NextRequest): Response | null {
  if (!isPinConfigured()) {
    return pinNotConfiguredResponse();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!verifySessionToken(token)) {
    return unauthorizedResponse();
  }

  return null;
}
