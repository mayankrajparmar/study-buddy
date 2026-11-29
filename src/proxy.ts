import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic auth check: send visitors without a session cookie to /login.
 * Pages and actions still verify the session properly on the server.
 */
export function proxy(request: NextRequest) {
  const hasSession = Boolean(getSessionCookie(request));
  const isLogin = request.nextUrl.pathname === "/login";

  // Only redirect away from protected pages. The login page always renders,
  // even with a cookie: a stale or expired cookie would otherwise bounce
  // between /login and /today forever.
  if (!hasSession && !isLogin) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Everything except API routes, Next internals, the service worker,
  // the manifest, icons and the offline page.
  matcher: [
    "/((?!api|_next/static|_next/image|sw\\.js|manifest\\.webmanifest|icons/|favicon\\.ico|offline).*)",
  ],
};
