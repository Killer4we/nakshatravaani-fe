import "server-only";
import {
  CHAT_RESPONSE_STYLES,
  NARRATIVE_LANGUAGES,
  NARRATIVE_STYLE_MODES,
  ORCHESTRATOR_REPORT_TYPES,
  type ChatMessageResponse,
  type ChatResponseStyle,
  type ChatSessionDetailResponse,
  type ChatSessionListResponse,
  type ChatSessionUpdateResponse,
  type NarrativeLanguage,
  type NarrativeStyleMode,
  type OrchestratorReportResponse,
  type OrchestratorReportType,
  type ReportNarrativeResponse,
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

  if (rawBody.response_style !== undefined && rawBody.response_style !== null) {
    payload.response_style = parseChatResponseStyle(rawBody.response_style);
  }

  if (idempotencyKey) {
    payload.idempotency_key = idempotencyKey;
  }

  const rawLoc = rawBody.event_location;
  if (rawLoc !== undefined && rawLoc !== null) {
    payload.event_location = validateEventLocation(rawLoc);
  }

  return payload;
}

function parseChatResponseStyle(raw?: unknown): ChatResponseStyle {
  if (raw === undefined || raw === null) return "plain_english";
  if (typeof raw !== "string" || !(CHAT_RESPONSE_STYLES as readonly string[]).includes(raw.trim())) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Field 'response_style' must be 'plain_english' or 'with_astrology'.",
    );
  }
  return raw.trim() as ChatResponseStyle;
}

export async function startChatSession(
  identity: VerifiedBffIdentity,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<SessionStartResponse> {
  const sessionId = requireNonEmptyString(rawBody, "session_id", 128);
  const matchingId = optionalString(rawBody, "matching_id", 128);
  const kundaliId = optionalString(rawBody, "kundali_id", 128);
  const responseStyle = parseChatResponseStyle(rawBody.response_style);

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
    response_style: responseStyle,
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

const NARRATIVE_REPORT_KEY_MAP: Record<string, string> = {
  career: "career",
  marriage: "marriage",
  "life-overview": "life_overview",
  life_overview: "life_overview",
  wealth: "wealth",
  education: "education",
  children: "children",
  spirituality: "spirituality",
  loyalty: "loyalty",
  health: "health",
};

function normalizeNarrativeRouteParams(
  reportType: string,
  recordId: string,
): { mappedType: string; cleanRecordId: string } {
  const mappedType = NARRATIVE_REPORT_KEY_MAP[reportType.trim().toLowerCase()];
  if (!mappedType) {
    throw new BffValidationError(404, "REPORT_TYPE_NOT_FOUND", "Unsupported narrative report type.");
  }
  const clean = typeof recordId === "string" ? recordId.trim() : "";
  if (!clean || !MATCHING_ID_RE.test(clean)) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Invalid report record_id parameter.");
  }
  return { mappedType, cleanRecordId: clean };
}

function parseNarrativeLanguage(raw?: unknown): NarrativeLanguage {
  if (raw === undefined || raw === null) return "en";
  if (typeof raw !== "string" || !(NARRATIVE_LANGUAGES as readonly string[]).includes(raw.trim())) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'language' must be 'en', 'hi', or 'hinglish'.");
  }
  return raw.trim() as NarrativeLanguage;
}

function parseNarrativeStyle(raw?: unknown): NarrativeStyleMode {
  if (raw === undefined || raw === null) return "plain_english";
  if (typeof raw !== "string" || !(NARRATIVE_STYLE_MODES as readonly string[]).includes(raw.trim())) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'style_mode' must be 'plain_english' or 'with_astrology'.");
  }
  return raw.trim() as NarrativeStyleMode;
}

function parseNarrativeBody(rawBody: Record<string, unknown>): {
  language: NarrativeLanguage;
  style_mode: NarrativeStyleMode;
} {
  if ("owner_uid" in rawBody || "user_id" in rawBody) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Client-supplied owner_uid or user_id is not permitted.",
    );
  }
  return {
    language: parseNarrativeLanguage(rawBody.language),
    style_mode: parseNarrativeStyle(rawBody.style_mode),
  };
}

export async function getReportNarrative(
  identity: VerifiedBffIdentity,
  reportType: string,
  recordId: string,
  query: { language?: string | null; style_mode?: string | null },
  ctx: ServerCallContext,
): Promise<ReportNarrativeResponse> {
  const { mappedType, cleanRecordId } = normalizeNarrativeRouteParams(reportType, recordId);
  const language = parseNarrativeLanguage(query.language ?? undefined);
  const styleMode = parseNarrativeStyle(query.style_mode ?? undefined);
  const qs = new URLSearchParams({ language, style_mode: styleMode }).toString();

  return callUpstreamJson<ReportNarrativeResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/reports/${encodeURIComponent(mappedType)}/${encodeURIComponent(cleanRecordId)}/narrative?${qs}`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function generateReportNarrative(
  identity: VerifiedBffIdentity,
  reportType: string,
  recordId: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<ReportNarrativeResponse> {
  const { mappedType, cleanRecordId } = normalizeNarrativeRouteParams(reportType, recordId);
  const body = parseNarrativeBody(rawBody);

  return callUpstreamJson<ReportNarrativeResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/reports/${encodeURIComponent(mappedType)}/${encodeURIComponent(cleanRecordId)}/narrative`,
    method: "POST",
    idToken: identity.idToken,
    body,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function regenerateReportNarrative(
  identity: VerifiedBffIdentity,
  reportType: string,
  recordId: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<ReportNarrativeResponse> {
  const { mappedType, cleanRecordId } = normalizeNarrativeRouteParams(reportType, recordId);
  const body = parseNarrativeBody(rawBody);

  return callUpstreamJson<ReportNarrativeResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/reports/${encodeURIComponent(mappedType)}/${encodeURIComponent(cleanRecordId)}/narrative/regenerate`,
    method: "POST",
    idToken: identity.idToken,
    body,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

function assertCleanMatchingId(matchingId: string): string {
  const clean = typeof matchingId === "string" ? matchingId.trim() : "";
  if (!clean || !MATCHING_ID_RE.test(clean)) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Invalid matching_id parameter.");
  }
  return clean;
}

export async function getMatchingNarrative(
  identity: VerifiedBffIdentity,
  matchingId: string,
  query: { language?: string | null; style_mode?: string | null },
  ctx: ServerCallContext,
): Promise<ReportNarrativeResponse> {
  const cleanId = assertCleanMatchingId(matchingId);
  const language = parseNarrativeLanguage(query.language ?? undefined);
  const styleMode = parseNarrativeStyle(query.style_mode ?? undefined);
  const qs = new URLSearchParams({ language, style_mode: styleMode }).toString();

  return callUpstreamJson<ReportNarrativeResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/matchings/${encodeURIComponent(cleanId)}/narrative?${qs}`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function generateMatchingNarrative(
  identity: VerifiedBffIdentity,
  matchingId: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<ReportNarrativeResponse> {
  const cleanId = assertCleanMatchingId(matchingId);
  const body = parseNarrativeBody(rawBody);

  return callUpstreamJson<ReportNarrativeResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/matchings/${encodeURIComponent(cleanId)}/narrative`,
    method: "POST",
    idToken: identity.idToken,
    body,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function regenerateMatchingNarrative(
  identity: VerifiedBffIdentity,
  matchingId: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<ReportNarrativeResponse> {
  const cleanId = assertCleanMatchingId(matchingId);
  const body = parseNarrativeBody(rawBody);

  return callUpstreamJson<ReportNarrativeResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/matchings/${encodeURIComponent(cleanId)}/narrative/regenerate`,
    method: "POST",
    idToken: identity.idToken,
    body,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

function parseBoundedInt(raw: string | null | undefined, fallback: number, min: number, max: number): number {
  if (raw === undefined || raw === null || raw === "") return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      `Pagination query must be an integer between ${min} and ${max}.`,
    );
  }
  return parsed;
}

export async function listChatSessions(
  identity: VerifiedBffIdentity,
  query: {
    limit?: string | null;
    offset?: string | null;
    kundali_id?: string | null;
    matching_id?: string | null;
    owner_uid?: string | null;
    user_id?: string | null;
  },
  ctx: ServerCallContext,
): Promise<ChatSessionListResponse> {
  if (query.owner_uid !== undefined && query.owner_uid !== null) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Client-supplied owner_uid is not permitted.");
  }
  if (query.user_id !== undefined && query.user_id !== null) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Client-supplied user_id is not permitted.");
  }
  const limit = parseBoundedInt(query.limit, 20, 1, 50);
  const offset = parseBoundedInt(query.offset, 0, 0, 10_000);
  const sp = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (query.kundali_id && query.kundali_id.trim()) {
    sp.set("kundali_id", query.kundali_id.trim());
  }
  if (query.matching_id && query.matching_id.trim()) {
    if (!MATCHING_ID_RE.test(query.matching_id.trim())) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Invalid matching_id filter.");
    }
    sp.set("matching_id", query.matching_id.trim());
  }

  return callUpstreamJson<ChatSessionListResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/v1/chat/sessions?${sp.toString()}`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function getChatSession(
  identity: VerifiedBffIdentity,
  sessionId: string,
  query: { limit?: string | null; offset?: string | null; owner_uid?: string | null; user_id?: string | null },
  ctx: ServerCallContext,
): Promise<ChatSessionDetailResponse> {
  if (query.owner_uid !== undefined && query.owner_uid !== null) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Client-supplied owner_uid is not permitted.");
  }
  if (query.user_id !== undefined && query.user_id !== null) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Client-supplied user_id is not permitted.");
  }
  const cleanId = requireNonEmptyString({ session_id: sessionId }, "session_id", 128);
  const limit = parseBoundedInt(query.limit, 50, 1, 100);
  const offset = parseBoundedInt(query.offset, 0, 0, 10_000);
  const qs = new URLSearchParams({ limit: String(limit), offset: String(offset) }).toString();

  return callUpstreamJson<ChatSessionDetailResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/v1/chat/sessions/${encodeURIComponent(cleanId)}?${qs}`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function updateChatSession(
  identity: VerifiedBffIdentity,
  sessionId: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<ChatSessionUpdateResponse> {
  if ("owner_uid" in rawBody || "user_id" in rawBody) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Client-supplied owner_uid or user_id is not permitted.",
    );
  }
  const cleanId = requireNonEmptyString({ session_id: sessionId }, "session_id", 128);
  const responseStyle = parseChatResponseStyle(rawBody.response_style);

  return callUpstreamJson<ChatSessionUpdateResponse>({
    service: "orchestrator",
    baseUrl: ctx.baseUrl ?? getOrchestratorBaseUrl(),
    path: `/api/v1/chat/sessions/${encodeURIComponent(cleanId)}`,
    method: "PATCH",
    idToken: identity.idToken,
    body: { response_style: responseStyle },
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}
