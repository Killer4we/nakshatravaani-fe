import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  cert,
  getApp,
  getApps,
  initializeApp,
  type App,
  type ServiceAccount,
} from "firebase-admin/app";
import { getAuth, type Auth } from "firebase-admin/auth";

const FIREBASE_ADMIN_APP_NAME = "nakshatravaani_fe";
const GLOBAL_SINGLETON_KEY = Symbol.for("nakshatravaani.firebaseAdminSingleton");

/**
 * Thrown when no Firebase Admin credential source is configured yet.
 */
export class FirebaseAdminNotConfiguredError extends Error {
  constructor() {
    super(
      "Firebase Admin isn't configured. Set FIREBASE_CREDENTIALS_PATH, GOOGLE_APPLICATION_CREDENTIALS, or FIREBASE_PROJECT_ID/FIREBASE_CLIENT_EMAIL/FIREBASE_PRIVATE_KEY.",
    );
    this.name = "FirebaseAdminNotConfiguredError";
  }
}

/**
 * Thrown when configured Firebase Admin credentials are conflicting, unreadable,
 * malformed, or mismatched with FIREBASE_PROJECT_ID. Never reveals file paths or secrets.
 */
export class FirebaseAdminConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FirebaseAdminConfigError";
  }
}

export interface ResolvedAdminCredentials {
  source: "credentials_path" | "google_application_credentials" | "inline_env";
  projectId: string;
  serviceAccount: ServiceAccount;
}

interface AdminSingletonState {
  auth: Auth | null;
  fingerprint: string | null;
}

function getSingletonState(): AdminSingletonState {
  const g = globalThis as Record<symbol, AdminSingletonState | undefined>;
  if (!g[GLOBAL_SINGLETON_KEY]) {
    g[GLOBAL_SINGLETON_KEY] = { auth: null, fingerprint: null };
  }
  return g[GLOBAL_SINGLETON_KEY]!;
}

function readAndValidateServiceAccountFile(
  filePath: string,
  expectedProjectId: string | undefined,
  source: "credentials_path" | "google_application_credentials",
): ResolvedAdminCredentials {
  let rawText: string;
  try {
    rawText = readFileSync(/*turbopackIgnore: true*/ filePath, "utf-8");
  } catch {
    throw new FirebaseAdminConfigError(
      "Firebase Admin credentials file is missing or unreadable.",
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new FirebaseAdminConfigError(
      "Firebase Admin credentials file is not valid JSON.",
    );
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new FirebaseAdminConfigError(
      "Firebase Admin credentials file must be a JSON object.",
    );
  }

  const record = parsed as Record<string, unknown>;
  if (record.type !== "service_account") {
    throw new FirebaseAdminConfigError(
      "Firebase Admin credentials file must be a valid service_account JSON.",
    );
  }

  const projectId =
    typeof record.project_id === "string" ? record.project_id.trim() : "";
  const clientEmail =
    typeof record.client_email === "string" ? record.client_email.trim() : "";
  const privateKey =
    typeof record.private_key === "string" ? record.private_key.trim() : "";

  if (!projectId || !clientEmail || !privateKey) {
    throw new FirebaseAdminConfigError(
      "Firebase Admin credentials file is missing required service-account fields.",
    );
  }

  if (expectedProjectId && projectId !== expectedProjectId) {
    throw new FirebaseAdminConfigError(
      "Configured FIREBASE_PROJECT_ID does not match the service-account credentials project_id.",
    );
  }

  return {
    source,
    projectId,
    serviceAccount: {
      projectId,
      clientEmail,
      privateKey,
    },
  };
}

/**
 * Resolve Firebase Admin credentials in strict priority order:
 * 1. FIREBASE_CREDENTIALS_PATH
 * 2. GOOGLE_APPLICATION_CREDENTIALS
 * 3. Inline env vars (FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY)
 */
export function resolveAdminCredentialConfig(
  env: NodeJS.ProcessEnv = process.env,
): ResolvedAdminCredentials {
  const configuredProjectId = env.FIREBASE_PROJECT_ID?.trim() || undefined;
  const credsPathRaw = env.FIREBASE_CREDENTIALS_PATH?.trim() || "";
  const gacPathRaw = env.GOOGLE_APPLICATION_CREDENTIALS?.trim() || "";

  if (credsPathRaw && gacPathRaw) {
    const resolvedPrimary = path.resolve(/*turbopackIgnore: true*/ credsPathRaw);
    const resolvedGac = path.resolve(/*turbopackIgnore: true*/ gacPathRaw);
    if (resolvedPrimary !== resolvedGac) {
      throw new FirebaseAdminConfigError(
        "Conflicting Firebase credential paths configured: FIREBASE_CREDENTIALS_PATH and GOOGLE_APPLICATION_CREDENTIALS differ.",
      );
    }
  }

  if (credsPathRaw) {
    return readAndValidateServiceAccountFile(
      credsPathRaw,
      configuredProjectId,
      "credentials_path",
    );
  }

  if (gacPathRaw) {
    return readAndValidateServiceAccountFile(
      gacPathRaw,
      configuredProjectId,
      "google_application_credentials",
    );
  }

  const clientEmail = env.FIREBASE_CLIENT_EMAIL?.trim() || "";
  const privateKeyRaw = env.FIREBASE_PRIVATE_KEY?.trim() || "";

  if (!configuredProjectId || !clientEmail || !privateKeyRaw) {
    throw new FirebaseAdminNotConfiguredError();
  }

  return {
    source: "inline_env",
    projectId: configuredProjectId,
    serviceAccount: {
      projectId: configuredProjectId,
      clientEmail,
      // .env files store the key with literal `\n` escapes; restore real newlines.
      privateKey: privateKeyRaw.replace(/\\n/g, "\n"),
    },
  };
}

export interface AdminInitDeps {
  env?: NodeJS.ProcessEnv;
  getAppsFn?: typeof getApps;
  getAppFn?: (name: string) => App;
  initializeAppFn?: typeof initializeApp;
  certFn?: typeof cert;
  getAuthFn?: typeof getAuth;
}

function getOrCreateAdminApp(
  resolved: ResolvedAdminCredentials,
  deps: AdminInitDeps,
): App {
  const getAppsFn = deps.getAppsFn ?? getApps;
  const getAppFn = deps.getAppFn ?? ((name: string) => getApp(name));
  const initFn = deps.initializeAppFn ?? initializeApp;
  const certFn = deps.certFn ?? cert;

  const existing = getAppsFn();
  const named = existing.find((app) => app.name === FIREBASE_ADMIN_APP_NAME);
  if (named) {
    return named;
  }

  // Fallback for apps initialized cleanly elsewhere under default name
  if (existing.length > 0 && getAppsFn === getApps) {
    try {
      return getAppFn(FIREBASE_ADMIN_APP_NAME);
    } catch {
      // Named app does not exist yet; initialize safely with its own name
    }
  }

  return initFn(
    {
      credential: certFn(resolved.serviceAccount),
      projectId: resolved.projectId,
    },
    FIREBASE_ADMIN_APP_NAME,
  );
}

export function resetAdminAuthForTests(): void {
  const state = getSingletonState();
  state.auth = null;
  state.fingerprint = null;
}

export function getAdminAuth(deps: AdminInitDeps = {}): Auth {
  const resolved = resolveAdminCredentialConfig(deps.env ?? process.env);
  const fingerprint = `${resolved.source}:${resolved.projectId}:${resolved.serviceAccount.clientEmail ?? ""}`;
  const state = getSingletonState();

  if (state.auth && state.fingerprint === fingerprint && Object.keys(deps).length === 0) {
    return state.auth;
  }

  const app = getOrCreateAdminApp(resolved, deps);
  const authInstance = (deps.getAuthFn ?? getAuth)(app);

  if (Object.keys(deps).length === 0) {
    state.auth = authInstance;
    state.fingerprint = fingerprint;
  }

  return authInstance;
}
