import "server-only";
import { NextResponse } from "next/server";
import { BffAuthError } from "./bff-auth";
import { getAllowedFrontendOrigins, getMaxBodyBytes } from "./env";
import { logBffEvent } from "./logger";
import { UpstreamServiceError } from "./upstream-client";

export class BffValidationError extends Error {
  constructor(
    public readonly status: 400 | 403 | 404 | 413 | 415,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "BffValidationError";
  }
}

const CORRELATION_ID_RE = /^[A-Za-z0-9\-_]{1,64}$/;

export function getCorrelationId(request: Request): string {
  const incoming = request.headers.get("x-correlation-id")?.trim();
  if (incoming && CORRELATION_ID_RE.test(incoming)) {
    return incoming;
  }
  return crypto.randomUUID();
}

export function assertSameOriginRequest(
  request: Request,
  allowedOrigins?: Set<string>,
): void {
  const secFetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (secFetchSite === "cross-site") {
    throw new BffValidationError(
      403,
      "CSRF_ORIGIN_REJECTED",
      "Cross-site requests are not allowed.",
    );
  }

  const originHeader = request.headers.get("origin")?.trim();
  if (!originHeader) {
    return;
  }

  let parsedOrigin: string;
  try {
    const parsed = new URL(originHeader);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Invalid protocol");
    }
    parsedOrigin = parsed.origin;
  } catch {
    throw new BffValidationError(
      403,
      "CSRF_ORIGIN_REJECTED",
      "Invalid request origin.",
    );
  }

  const configured = allowedOrigins ?? getAllowedFrontendOrigins();
  if (configured.has(parsedOrigin)) {
    return;
  }

  try {
    const reqOrigin = new URL(request.url).origin;
    if (parsedOrigin === reqOrigin) {
      return;
    }
  } catch {
    // Fall through to rejection when request URL lacks valid origin
  }

  throw new BffValidationError(
    403,
    "CSRF_ORIGIN_REJECTED",
    "Request origin is not allowed.",
  );
}

async function readUtf8BodyWithLimit(request: Request, maxBytes: number): Promise<string> {
  const rawLength = request.headers.get("content-length")?.trim();
  if (rawLength) {
    const parsedLength = Number.parseInt(rawLength, 10);
    if (Number.isFinite(parsedLength) && parsedLength > maxBytes) {
      throw new BffValidationError(
        413,
        "PAYLOAD_TOO_LARGE",
        "Request payload exceeds maximum allowed size.",
      );
    }
  }

  if (!request.body) {
    const text = await request.text();
    if (Buffer.byteLength(text, "utf-8") > maxBytes) {
      throw new BffValidationError(
        413,
        "PAYLOAD_TOO_LARGE",
        "Request payload exceeds maximum allowed size.",
      );
    }
    return text;
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => undefined);
          throw new BffValidationError(
            413,
            "PAYLOAD_TOO_LARGE",
            "Request payload exceeds maximum allowed size.",
          );
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, totalBytes).toString("utf-8");
}

export async function parseJsonObject(
  request: Request,
  maxBytes?: number,
): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type")?.trim().toLowerCase() ?? "";
  if (
    !contentType ||
    !(contentType === "application/json" || contentType.startsWith("application/json;"))
  ) {
    throw new BffValidationError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Content-Type must be application/json.",
    );
  }

  const text = await readUtf8BodyWithLimit(request, maxBytes ?? getMaxBodyBytes());

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new BffValidationError(400, "INVALID_JSON", "Request body must be valid JSON.");
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new BffValidationError(400, "INVALID_BODY", "Request body must be a JSON object.");
  }
  return raw as Record<string, unknown>;
}

export async function parseOptionalJsonObject(
  request: Request,
  maxBytes?: number,
): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("content-type")?.trim().toLowerCase() ?? "";
  const contentLength = request.headers.get("content-length")?.trim();
  if (!contentType && (!contentLength || contentLength === "0")) {
    return {};
  }
  return parseJsonObject(request, maxBytes);
}

export function requireNonEmptyString(
  obj: Record<string, unknown>,
  field: string,
  maxLen = 256,
): string {
  const val = obj[field];
  if (typeof val !== "string" || !val.trim()) {
    throw new BffValidationError(400, "VALIDATION_ERROR", `Field '${field}' is required.`);
  }
  const trimmed = val.trim();
  if (trimmed.length > maxLen) {
    throw new BffValidationError(400, "VALIDATION_ERROR", `Field '${field}' exceeds maximum length.`);
  }
  return trimmed;
}

export function optionalString(
  obj: Record<string, unknown>,
  field: string,
  maxLen = 256,
): string | undefined {
  const val = obj[field];
  if (val === undefined || val === null || val === "") {
    return undefined;
  }
  if (typeof val !== "string") {
    throw new BffValidationError(400, "VALIDATION_ERROR", `Field '${field}' must be a string.`);
  }
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  if (trimmed.length > maxLen) {
    throw new BffValidationError(400, "VALIDATION_ERROR", `Field '${field}' exceeds maximum length.`);
  }
  return trimmed;
}

export function toBffErrorResponse(
  error: unknown,
  routePath: string,
  correlationId: string,
): NextResponse {
  if (error instanceof BffAuthError) {
    logBffEvent({
      level: error.status >= 500 ? "error" : "warn",
      scope: "bff_auth",
      path: routePath,
      status: error.status,
      correlationId,
      code: error.code,
    });
    return NextResponse.json(
      { error: error.message, code: error.code },
      {
        status: error.status,
        headers: {
          "Cache-Control": "no-store",
          "X-Correlation-Id": correlationId,
        },
      },
    );
  }

  if (error instanceof BffValidationError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      {
        status: error.status,
        headers: {
          "Cache-Control": "no-store",
          "X-Correlation-Id": correlationId,
        },
      },
    );
  }

  if (error instanceof UpstreamServiceError) {
    return NextResponse.json(
      { error: error.message, code: error.code },
      {
        status: error.status,
        headers: {
          "Cache-Control": "no-store",
          "X-Correlation-Id": correlationId,
        },
      },
    );
  }

  logBffEvent({
    level: "error",
    scope: "bff_route",
    path: routePath,
    status: 500,
    correlationId,
    code: "INTERNAL_BFF_ERROR",
  });
  return NextResponse.json(
    { error: "Internal server error.", code: "INTERNAL_BFF_ERROR" },
    {
      status: 500,
      headers: {
        "Cache-Control": "no-store",
        "X-Correlation-Id": correlationId,
      },
    },
  );
}
