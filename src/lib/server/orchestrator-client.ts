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
    if (typeof rawLoc !== "object" || Array.isArray(rawLoc)) {
      throw new BffValidationError(
        400,
        "VALIDATION_ERROR",
        "Field 'event_location' must be an object.",
      );
    }
    payload.event_location = rawLoc;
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

  // Derive user_id strictly from verified Firebase UID — never trust client body
  const payload: Record<string, unknown> = {
    session_id: sessionId,
    user_id: identity.uid,
  };
  if (matchingId) {
    payload.matching_id = matchingId;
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
): Promise<OrchestratorReportResponse> {
  const normalized = reportType.trim().toLowerCase() as OrchestratorReportType;
  if (!(ORCHESTRATOR_REPORT_TYPES as readonly string[]).includes(normalized)) {
    throw new BffValidationError(404, "REPORT_TYPE_NOT_FOUND", "Unsupported report type.");
  }

  return callUpstreamJson<OrchestratorReportResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/v1/reports/${normalized}`,
    idToken: identity.idToken,
    // Always bind report generation to verified Firebase UID
    body: { user_id: identity.uid },
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}
