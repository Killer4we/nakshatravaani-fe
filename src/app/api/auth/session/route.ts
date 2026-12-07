import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { FirebaseAdminNotConfiguredError, getAdminAuth } from "@/lib/firebase/admin";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "@/lib/auth/constants";

/**
 * Exchanges a short-lived Firebase ID token (from the client SDK, right
 * after sign-in) for a long-lived, httpOnly session cookie. This is
 * Firebase's documented session-cookie pattern for SSR apps — it keeps the
 * token out of localStorage/JS reach and lets Server Components read
 * `getCurrentUser()` without shipping the Admin SDK to the browser.
 */
export async function POST(request: Request) {
  let idToken: string | undefined;

  try {
    ({ idToken } = (await request.json()) as { idToken?: string });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (!idToken) {
    return NextResponse.json({ error: "Missing idToken" }, { status: 400 });
  }

  try {
    const adminAuth = getAdminAuth();

    // checkRevoked: reject tokens for accounts that were just disabled/revoked.
    await adminAuth.verifyIdToken(idToken, true);

    const sessionCookie = await adminAuth.createSessionCookie(idToken, {
      expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
    });

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
      maxAge: SESSION_MAX_AGE_SECONDS,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return NextResponse.json({ status: "ok" });
  } catch (error) {
    if (error instanceof FirebaseAdminNotConfiguredError) {
      return NextResponse.json({ error: error.message }, { status: 503 });
    }
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  return NextResponse.json({ status: "ok" });
}
