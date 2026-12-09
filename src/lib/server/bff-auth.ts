import "server-only";
import { cookies } from "next/headers";
import type { DecodedIdToken } from "firebase-admin/auth";
import { SESSION_COOKIE_NAME } from "@/lib/auth/constants";
import {
  FirebaseAdminConfigError,
  FirebaseAdminNotConfiguredError,
  getAdminAuth,
} from "@/lib/firebase/admin";
import { assertSameOriginRequest } from "./route-helpers";

export class BffAuthError extends Error {
  constructor(
    public readonly status: 401 | 403 | 503,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "BffAuthError";
  }
}

export interface VerifiedBffIdentity {
  uid: string;
  email?: string;
  idToken: string;
}

export interface BffAuthVerifier {
  verifySessionCookie(cookie: string, checkRevoked: boolean): Promise<DecodedIdToken>;
  verifyIdToken(token: string, checkRevoked: boolean): Promise<DecodedIdToken>;
}

export interface BffAuthDeps {
  getSessionCookie?: () => Promise<string | undefined>;
  verifier?: BffAuthVerifier;
  allowedOrigins?: Set<string>;
}

function extractBearerToken(request: Request): string {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new BffAuthError(
      401,
      "TOKEN_MISSING",
      "Authorization Bearer Firebase ID token is required.",
    );
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    throw new BffAuthError(401, "TOKEN_EMPTY", "Bearer token cannot be empty.");
  }
  return token;
}

async function readDefaultSessionCookie(): Promise<string | undefined> {
  const store = await cookies();
  return store.get(SESSION_COOKIE_NAME)?.value;
}

/**
 * Verifies BOTH the server-side `httpOnly` Firebase session cookie AND the
 * incoming short-lived Firebase ID token, ensuring their verified UIDs match.
 *
 * Security invariants:
 * - Never treats a session cookie as a Firebase ID token.
 * - Never forwards session cookies or `X-Internal-Token` upstream.
 * - Always fails closed (401/503) on missing, expired, revoked, or mismatched credentials.
 */
export async function authenticateBffRequest(
  request: Request,
  deps: BffAuthDeps = {},
): Promise<VerifiedBffIdentity> {
  assertSameOriginRequest(request, deps.allowedOrigins);

  if (request.headers.has("x-internal-token")) {
    throw new BffAuthError(
      403,
      "INTERNAL_TOKEN_FORBIDDEN",
      "Internal service headers cannot be supplied by browser callers.",
    );
  }

  const sessionCookie = (
    deps.getSessionCookie ? await deps.getSessionCookie() : await readDefaultSessionCookie()
  )?.trim();

  if (!sessionCookie) {
    throw new BffAuthError(401, "SESSION_MISSING", "Authentication session is required.");
  }

  const idToken = extractBearerToken(request);

  if (idToken === sessionCookie) {
    throw new BffAuthError(
      401,
      "COOKIE_AS_TOKEN_FORBIDDEN",
      "Firebase session cookie cannot be used as a Bearer ID token.",
    );
  }

  let verifier: BffAuthVerifier;
  try {
    verifier = deps.verifier ?? getAdminAuth();
  } catch (err) {
    if (err instanceof FirebaseAdminNotConfiguredError || err instanceof FirebaseAdminConfigError) {
      throw new BffAuthError(503, "AUTH_NOT_CONFIGURED", err.message);
    }
    throw new BffAuthError(503, "AUTH_UNAVAILABLE", "Authentication service unavailable.");
  }

  let decodedSession: DecodedIdToken;
  try {
    decodedSession = await verifier.verifySessionCookie(sessionCookie, true);
  } catch (err) {
    if (err instanceof FirebaseAdminNotConfiguredError || err instanceof FirebaseAdminConfigError) {
      throw new BffAuthError(503, "AUTH_NOT_CONFIGURED", err.message);
    }
    throw new BffAuthError(401, "SESSION_INVALID", "Session is expired or invalid.");
  }

  let decodedIdToken: DecodedIdToken;
  try {
    decodedIdToken = await verifier.verifyIdToken(idToken, true);
  } catch (err) {
    if (err instanceof FirebaseAdminNotConfiguredError || err instanceof FirebaseAdminConfigError) {
      throw new BffAuthError(503, "AUTH_NOT_CONFIGURED", err.message);
    }
    throw new BffAuthError(401, "TOKEN_INVALID", "Authentication token is expired or invalid.");
  }

  const sessionUid = typeof decodedSession?.uid === "string" ? decodedSession.uid.trim() : "";
  const tokenUid = typeof decodedIdToken?.uid === "string" ? decodedIdToken.uid.trim() : "";

  if (!sessionUid || !tokenUid) {
    throw new BffAuthError(401, "TOKEN_INVALID", "Invalid authentication identity.");
  }

  if (sessionUid !== tokenUid) {
    throw new BffAuthError(
      401,
      "IDENTITY_MISMATCH",
      "Session identity does not match Bearer token identity.",
    );
  }

  return {
    uid: tokenUid,
    email: typeof decodedIdToken.email === "string" ? decodedIdToken.email : undefined,
    idToken,
  };
}
