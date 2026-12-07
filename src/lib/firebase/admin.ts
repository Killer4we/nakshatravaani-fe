import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";

/**
 * Thrown when a route tries to use the Admin SDK before real service-account
 * env vars are set. Callers (the session route, `getCurrentUser`) catch this
 * and degrade to "signed out" / a clear 503 instead of a raw crash.
 */
export class FirebaseAdminNotConfiguredError extends Error {
  constructor() {
    super(
      "Firebase Admin isn't configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and FIREBASE_PRIVATE_KEY.",
    );
    this.name = "FirebaseAdminNotConfiguredError";
  }
}

let cachedAuth: Auth | null = null;

function createAdminApp(): App {
  if (getApps().length > 0) {
    return getApps()[0]!;
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKeyRaw = process.env.FIREBASE_PRIVATE_KEY;

  if (!projectId || !clientEmail || !privateKeyRaw) {
    throw new FirebaseAdminNotConfiguredError();
  }

  return initializeApp({
    credential: cert({
      projectId,
      clientEmail,
      // .env files store the key with literal `\n` escapes; restore real newlines.
      privateKey: privateKeyRaw.replace(/\\n/g, "\n"),
    }),
  });
}

export function getAdminAuth(): Auth {
  if (!cachedAuth) {
    cachedAuth = getAuth(createAdminApp());
  }
  return cachedAuth;
}
