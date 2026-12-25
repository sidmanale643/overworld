import { NextResponse, type NextRequest } from 'next/server';
import { updateSession } from './lib/supabase/proxy';

/** Pages anyone may see. Every other page, and every API route, needs someone signed in. */
const OPEN = new Set(['/', '/sign-in']);
const SIGNED_IN_HOME = '/coach';

export async function proxy(request: NextRequest) {
  const { response, signedIn } = await updateSession(request);
  const path = request.nextUrl.pathname;

  if (!signedIn && path.startsWith('/api/')) {
    return NextResponse.json({ error: 'Sign in first' }, { status: 401 });
  }
  if (!signedIn && !OPEN.has(path)) {
    const signIn = new URL('/sign-in', request.url);
    signIn.searchParams.set('next', path + request.nextUrl.search);
    return NextResponse.redirect(signIn);
  }
  if (signedIn && path === '/sign-in') {
    return NextResponse.redirect(new URL(SIGNED_IN_HOME, request.url));
  }
  return response();
}

export const config = {
  // Not for Next's own files or the icon.
  matcher: ['/((?!_next/static|_next/image|icon.svg|favicon.ico).*)'],
};
