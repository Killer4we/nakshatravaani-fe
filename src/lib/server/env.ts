import "server-only";

const DEFAULT_ORCHESTRATOR_URL = "http://localhost:8001";
const DEFAULT_ASTRO_ENGINE_URL = "http://localhost:8002";
const DEFAULT_UPSTREAM_TIMEOUT_MS = 30_000;
const DEFAULT_STREAM_TIMEOUT_MS = 120_000;
const DEFAULT_MAX_BODY_BYTES = 131_072; // 128 KiB

function resolveServerUrl(envName: string, devDefault: string): string {
  const raw = process.env[envName]?.trim();
  const value = raw || (process.env.NODE_ENV !== "production" ? devDefault : "");
  if (!value) {
    throw new Error(`Missing required server environment variable: ${envName}`);
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`Invalid URL in server environment variable: ${envName}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Unsupported protocol in server environment variable: ${envName}`);
  }
  const host = parsed.hostname.toLowerCase();
  if (
    process.env.NODE_ENV === "production" &&
    (host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host === "::1" || host === "[::1]")
  ) {
    throw new Error(`Localhost URL not permitted in production for server environment variable: ${envName}`);
  }
  return value.replace(/\/+$/, "");
}

function resolveTimeoutMs(
  envName: string,
  fallback: number,
  minMs: number,
  maxMs: number,
): number {
  const raw = process.env[envName]?.trim();
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(maxMs, Math.max(minMs, parsed));
}

export function getOrchestratorBaseUrl(): string {
  return resolveServerUrl("ORCHESTRATOR_API_URL", DEFAULT_ORCHESTRATOR_URL);
}

export function getAstroEngineBaseUrl(): string {
  return resolveServerUrl("ASTRO_ENGINE_API_URL", DEFAULT_ASTRO_ENGINE_URL);
}

export function getUpstreamTimeoutMs(): number {
  return resolveTimeoutMs(
    "BFF_UPSTREAM_TIMEOUT_MS",
    DEFAULT_UPSTREAM_TIMEOUT_MS,
    1_000,
    120_000,
  );
}

export function getStreamTimeoutMs(): number {
  return resolveTimeoutMs(
    "BFF_STREAM_TIMEOUT_MS",
    DEFAULT_STREAM_TIMEOUT_MS,
    5_000,
    300_000,
  );
}

export function getMaxBodyBytes(): number {
  return resolveTimeoutMs(
    "BFF_MAX_BODY_BYTES",
    DEFAULT_MAX_BODY_BYTES,
    4_096,
    1_048_576,
  );
}

export function getAllowedFrontendOrigins(): Set<string> {
  const raw = process.env.ALLOWED_FRONTEND_ORIGINS?.trim();
  const allowed = new Set<string>();
  if (!raw) return allowed;

  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        allowed.add(parsed.origin);
      }
    } catch {
      // Ignore invalid origin entries rather than broadening match
    }
  }
  return allowed;
}
