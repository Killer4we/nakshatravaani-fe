import "server-only";
import {
  ORCHESTRATOR_REPORT_TYPES,
  type ChatMessageResponse,
  type OrchestratorReportResponse,
  type OrchestratorReportType,
  type SessionStartResponse,
} from "@/lib/api/types";
import type { VerifiedBffIdentity } from "./bff-auth";
import {
  getOrchestratorBaseUrl,
  getStreamTimeoutMs,
  getUpstreamTimeoutMs,
} from "./env";
import {
  BffValidationError,
  optionalString,
  requireNonEmptyString,
} from "./route-helpers";
import { callUpstreamJson, proxyUpstreamSse } from "./upstream-client";

export interface ServerCallContext {
  correlationId: string;
  signal?: AbortSignal;
  baseUrl?: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

const MATCHING_ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

function validateEventLocation(rawLoc: unknown): Record<string, unknown> {
  if (typeof rawLoc !== "object" || rawLoc === null || Array.isArray(rawLoc)) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Field 'event_location' must be an object.",
    );
  }
  const obj = rawLoc as Record<string, unknown>;
  const lat = obj.latitude;
  const lon = obj.longitude;
  const tz = obj.timezone;

  if (typeof lat !== "number" || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Field 'event_location.latitude' must be a finite number between -90 and 90.",
    );
  }
  if (typeof lon !== "number" || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Field 'event_location.longitude' must be a finite number between -180 and 180.",
    );
  }
  if (typeof tz !== "string" || tz.trim().length === 0 || tz.trim().length > 100) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Field 'event_location.timezone' must be a non-empty IANA timezone string.",
    );
  }

  const sanitized: Record<string, unknown> = {
    latitude: lat,
    longitude: lon,
    timezone: tz.trim(),
  };

  if (obj.place !== undefined && obj.place !== null) {
    if (typeof obj.place !== "string" || obj.place.trim().length > 200) {
      throw new BffValidationError(
        400,
        "VALIDATION_ERROR",
        "Field 'event_location.place' must be a string up to 200 characters.",
      );
    }
    if (obj.place.trim().length > 0) {
      sanitized.place = obj.place.trim();
    }
  }

  if (obj.elevation_m !== undefined && obj.elevation_m !== null) {
    if (
      typeof obj.elevation_m !== "number" ||
      !Number.isFinite(obj.elevation_m) ||
      obj.elevation_m < -500 ||
      obj.elevation_m > 9000
    ) {
      throw new BffValidationError(
        400,
        "VALIDATION_ERROR",
        "Field 'event_location.elevation_m' must be a finite number between -500 and 9000.",
      );
    }
    sanitized.elevation_m = obj.elevation_m;
  }

  return sanitized;
}

function buildChatMessagePayload(
  rawBody: Record<string, unknown>,
  correlationId: string,
): Record<string, unknown> {
  const sessionId = requireNonEmptyString(rawBody, "session_id", 128);
  const message = requireNonEmptyString(rawBody, "message", 8_000);
  const idempotencyKey = optionalString(rawBody, "idempotency_key", 128);
  const bodyCorrelationId = optionalString(rawBody, "correlation_id", 128) ?? correlationId;

  const payload: Record<string, unknown> = {
    session_id: sessionId,
    message,
    correlation_id: bodyCorrelationId,
  };

  if (idempotencyKey) {
    payload.idempotency_key = idempotencyKey;
  }

  const rawLoc = rawBody.event_location;
  if (rawLoc !== undefined && rawLoc !== null) {
    payload.event_location = validateEventLocation(rawLoc);
  }

  return payload;
}

export async function startChatSession(
  identity: VerifiedBffIdentity,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<SessionStartResponse> {
  const sessionId = requireNonEmptyString(rawBody, "session_id", 128);
  const matchingId = optionalString(rawBody, "matching_id", 128);
  const kundaliId = optionalString(rawBody, "kundali_id", 128);

  if (matchingId && !MATCHING_ID_RE.test(matchingId)) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Field 'matching_id' contains unsupported characters.",
    );
  }

  // Derive user_id strictly from verified Firebase UID — never trust client body
  const payload: Record<string, unknown> = {
    session_id: sessionId,
    user_id: identity.uid,
  };
  if (matchingId) {
    payload.matching_id = matchingId;
  }
  if (kundaliId) {
    payload.kundali_id = kundaliId;
  }

  return callUpstreamJson<SessionStartResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: "/api/v1/chat/session/start",
    idToken: identity.idToken,
    body: payload,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function sendChatMessage(
  identity: VerifiedBffIdentity,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<ChatMessageResponse> {
  const payload = buildChatMessagePayload(rawBody, ctx.correlationId);

  return callUpstreamJson<ChatMessageResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: "/api/v1/chat/message",
    idToken: identity.idToken,
    body: payload,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function streamChatMessage(
  identity: VerifiedBffIdentity,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<Response> {
  const payload = buildChatMessagePayload(rawBody, ctx.correlationId);

  return proxyUpstreamSse({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: "/api/v1/chat/message/stream",
    idToken: identity.idToken,
    body: payload,
    timeoutMs: ctx.timeoutMs ?? getStreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function generateOrchestratorReport(
  identity: VerifiedBffIdentity,
  reportType: string,
  ctx: ServerCallContext,
  rawBody?: Record<string, unknown>,
): Promise<OrchestratorReportResponse> {
  const normalized = reportType.trim().toLowerCase() as OrchestratorReportType;
  if (!(ORCHESTRATOR_REPORT_TYPES as readonly string[]).includes(normalized)) {
    throw new BffValidationError(404, "REPORT_TYPE_NOT_FOUND", "Unsupported report type.");
  }

  const kundaliId = optionalString(rawBody ?? {}, "kundali_id", 128);
  const body: Record<string, unknown> = { user_id: identity.uid };
  if (kundaliId) {
    body.kundali_id = kundaliId;
  }

  return callUpstreamJson<OrchestratorReportResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/v1/reports/${normalized}`,
    idToken: identity.idToken,
    // Always bind report generation to verified Firebase UID
    body,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}
