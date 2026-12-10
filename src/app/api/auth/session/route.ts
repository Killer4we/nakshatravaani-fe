import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, SESSION_MAX_AGE_SECONDS } from "@/lib/auth/constants";
import {
  FirebaseAdminConfigError,
  FirebaseAdminNotConfiguredError,
  getAdminAuth,
} from "@/lib/firebase/admin";
import {
  assertSameOriginRequest,
  getCorrelationId,
  parseJsonObject,
  requireNonEmptyString,
  toBffErrorResponse,
} from "@/lib/server/route-helpers";

export const maxDuration = 15;

/**
 * Exchanges a short-lived Firebase ID token (from the client SDK, right
 * after sign-in) for a long-lived, httpOnly session cookie. This is
 * Firebase's documented session-cookie pattern for SSR apps â€” it keeps the
 * token out of localStorage/JS reach and lets Server Components read
 * `getCurrentUser()` without shipping the Admin SDK to the browser.
 */
export async function POST(request: Request) {
  const correlationId = getCorrelationId(request);
  let idToken: string;

  try {
    assertSameOriginRequest(request);
    const body = await parseJsonObject(request);
    idToken = requireNonEmptyString(body, "idToken", 8_192);
  } catch (error) {
    return toBffErrorResponse(error, "/api/auth/session", correlationId);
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

    return NextResponse.json(
      { status: "ok" },
      {
        headers: {
          "Cache-Control": "no-store",
          "X-Correlation-Id": correlationId,
        },
      },
    );
  } catch (error) {
    if (error instanceof FirebaseAdminNotConfiguredError || error instanceof FirebaseAdminConfigError) {
      return NextResponse.json(
        { error: error.message },
        {
          status: 503,
          headers: {
            "Cache-Control": "no-store",
            "X-Correlation-Id": correlationId,
          },
        },
      );
    }
    return NextResponse.json(
      { error: "Unauthorized" },
      {
        status: 401,
        headers: {
          "Cache-Control": "no-store",
          "X-Correlation-Id": correlationId,
        },
      },
    );
  }
}

export async function DELETE(request: Request) {
  const correlationId = getCorrelationId(request);
  try {
    assertSameOriginRequest(request);
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
    return NextResponse.json(
      { status: "ok" },
      {
        headers: {
          "Cache-Control": "no-store",
          "X-Correlation-Id": correlationId,
        },
      },
    );
  } catch (error) {
    return toBffErrorResponse(error, "/api/auth/session", correlationId);
  }
}
