import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";

/**
 * This runs on the Edge runtime and can only check whether the session
 * cookie is PRESENT — the Admin SDK (used to actually verify it) needs the
 * Node.js runtime, not Edge. This is an optimistic redirect to avoid a
 * flash of protected UI; `getCurrentUser()` (Node runtime, in the
 * page/layout) is the real check.
 */
const PROTECTED_PATHS = ["/chat", "/kundali", "/reports", "/profile"];
const AUTH_PATHS = ["/login"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_COOKIE_NAME);

  const isProtected = PROTECTED_PATHS.some((path) => pathname.startsWith(path));
  const isAuthPage = AUTH_PATHS.some((path) => pathname.startsWith(path));

  if (isProtected && !hasSession) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && hasSession) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/chat/:path*",
    "/kundali/:path*",
    "/reports/:path*",
    "/profile/:path*",
    "/login",
  ],
};
