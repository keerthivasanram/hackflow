import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_ROUTES = ['/dashboard', '/team', '/submission', '/judge', '/admin'];
const ORGANIZER_ROUTES = ['/hackathon/create'];
const ADMIN_ROUTES = ['/admin'];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Don't redirect RSC prefetch requests. Next.js prefetches <Link> targets
  // (e.g. the "Create Event" sidebar link) with a background RSC request; if
  // the middleware redirects that prefetch, the router logs a spurious 404 for
  // the route. Let prefetches through — real navigations are still guarded below.
  const isPrefetch =
    request.headers.get('next-router-prefetch') === '1' ||
    request.headers.get('purpose') === 'prefetch';
  if (isPrefetch) {
    return NextResponse.next();
  }

  const token =
    request.cookies.get('hackflow-token')?.value ||
    request.headers.get('x-hackflow-token');

  const isProtected = PROTECTED_ROUTES.some((r) => pathname.startsWith(r));
  const isOrganizerRoute = ORGANIZER_ROUTES.some((r) => pathname.startsWith(r));

  if ((isProtected || isOrganizerRoute) && !token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|public).*)'],
};
