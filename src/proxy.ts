import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  SESSION_COOKIE,
  isPinConfigured,
  verifySessionToken,
} from '@/lib/auth/session';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/api/auth/pin') {
    return NextResponse.next();
  }

  const isApi = pathname.startsWith('/api/');
  const isDashboard = pathname === '/dashboard' || pathname.startsWith('/dashboard/');

  if (!isApi && !isDashboard) {
    return NextResponse.next();
  }

  if (!isPinConfigured()) {
    if (isApi) {
      return NextResponse.json(
        {
          error:
            'PIN authentication is not configured. Set the LOOM_PLANNER_PIN environment variable.',
        },
        { status: 503 }
      );
    }
    return NextResponse.redirect(new URL('/', request.url));
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (!verifySessionToken(token)) {
    if (isApi) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.redirect(new URL('/', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard', '/dashboard/:path*', '/api/:path*'],
};
