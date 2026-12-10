import "server-only";
import {
  ASTRO_ANALYSIS_PATHS,
  ASTRO_DOMAIN_REPORT_PATHS,
  DIVISIONAL_CHART_CODES,
  type AstroAnalysisKind,
  type AstroAnalysisResponse,
  type AstroDomainReportType,
  type DivisionalChartCode,
  type DivisionalChartResponse,
  type DomainReportResponse,
  type KundaliDeleteResponse,
  type KundaliHistoryResponse,
  type KundaliListResponse,
  type KundaliResponse,
  type MatchingReportResponse,
} from "@/lib/api/types";
import type { VerifiedBffIdentity } from "./bff-auth";
import { getAstroEngineBaseUrl, getUpstreamTimeoutMs } from "./env";
import type { ServerCallContext } from "./orchestrator-client";
import {
  BffValidationError,
  optionalString,
  requireNonEmptyString,
} from "./route-helpers";
import { callUpstreamJson, proxyUpstreamBinary } from "./upstream-client";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function parseOptionalGender(rawBody: Record<string, unknown>): "M" | "F" | undefined {
  const raw = optionalString(rawBody, "gender", 4);
  if (!raw) return undefined;
  const upper = raw.toUpperCase();
  if (upper !== "M" && upper !== "F") {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'gender' must be 'M' or 'F'.");
  }
  return upper;
}

/**
 * Permitted user-facing Astro Engine (:8002) client.
 * Intentionally excludes `/api/backtest`, `/api/soul_partner_blueprint`,
 * and all `routes_predictive.py` routes.
 */
export async function generateKundali(
  identity: VerifiedBffIdentity,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<KundaliResponse> {
  const kundaliId = optionalString(rawBody, "kundali_id", 128);
  const gender = parseOptionalGender(rawBody);
  const payload: Record<string, unknown> = {};

  if (kundaliId) {
    payload.kundali_id = kundaliId;
    if (gender) payload.gender = gender;
  } else {
    const name = requireNonEmptyString(rawBody, "name", 100);
    const dob = requireNonEmptyString(rawBody, "dob", 10);
    const time = requireNonEmptyString(rawBody, "time", 5);
    const place = requireNonEmptyString(rawBody, "place", 200);
    const timezone = optionalString(rawBody, "timezone", 100);

    if (!DATE_RE.test(dob)) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'dob' must be YYYY-MM-DD.");
    }
    if (!TIME_RE.test(time)) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'time' must be HH:MM (24h).");
    }
    if (place.length < 2) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'place' must be at least 2 characters.");
    }

    payload.name = name;
    payload.dob = dob;
    payload.time = time;
    payload.place = place;
    if (timezone) payload.timezone = timezone;
    if (gender) payload.gender = gender;
  }

  return callUpstreamJson<KundaliResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: "/api/generate_kundali",
    idToken: identity.idToken,
    body: payload,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function generateDivisionalChart(
  identity: VerifiedBffIdentity,
  chart: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<DivisionalChartResponse> {
  const normalized = chart.trim().toLowerCase() as DivisionalChartCode;
  if (!(DIVISIONAL_CHART_CODES as readonly string[]).includes(normalized)) {
    throw new BffValidationError(404, "CHART_NOT_FOUND", "Unsupported divisional chart.");
  }

  const kundaliId = requireNonEmptyString(rawBody, "kundali_id", 128);

  return callUpstreamJson<DivisionalChartResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/generate_${normalized}`,
    idToken: identity.idToken,
    body: { kundali_id: kundaliId },
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function generateDomainReport(
  identity: VerifiedBffIdentity,
  reportType: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<DomainReportResponse> {
  const normalized = reportType.trim().toLowerCase() as AstroDomainReportType;
  const backendPath = ASTRO_DOMAIN_REPORT_PATHS[normalized];
  if (!backendPath) {
    throw new BffValidationError(404, "REPORT_TYPE_NOT_FOUND", "Unsupported domain report.");
  }

  const kundaliId = requireNonEmptyString(rawBody, "kundali_id", 128);

  return callUpstreamJson<DomainReportResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: backendPath,
    idToken: identity.idToken,
    body: { kundali_id: kundaliId },
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function generateMatchingReport(
  identity: VerifiedBffIdentity,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<MatchingReportResponse> {
  const kid1 = requireNonEmptyString(rawBody, "kundali_id_1", 128);
  const kid2 = requireNonEmptyString(rawBody, "kundali_id_2", 128);

  if (kid1 === kid2) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "kundali_id_1 and kundali_id_2 must be different.",
    );
  }

  return callUpstreamJson<MatchingReportResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: "/api/matching_report",
    idToken: identity.idToken,
    body: { kundali_id_1: kid1, kundali_id_2: kid2 },
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function generateAnalysis(
  identity: VerifiedBffIdentity,
  kind: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<AstroAnalysisResponse> {
  const normalized = kind.trim().toLowerCase() as AstroAnalysisKind;
  const backendPath = ASTRO_ANALYSIS_PATHS[normalized];
  if (!backendPath) {
    throw new BffValidationError(404, "ANALYSIS_NOT_FOUND", "Unsupported analysis endpoint.");
  }

  const kundaliId = requireNonEmptyString(rawBody, "kundali_id", 128);

  return callUpstreamJson<AstroAnalysisResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: backendPath,
    idToken: identity.idToken,
    body: { kundali_id: kundaliId },
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function generateChartImage(
  identity: VerifiedBffIdentity,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<Response> {
  const kundaliId = requireNonEmptyString(rawBody, "kundali_id", 128);
  const rawStyle = optionalString(rawBody, "style", 32)?.toLowerCase();
  const title = optionalString(rawBody, "title", 120);

  if (rawStyle && rawStyle !== "south_indian" && rawStyle !== "north_indian") {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Field 'style' must be 'south_indian' or 'north_indian'.",
    );
  }

  const payload: Record<string, unknown> = { kundali_id: kundaliId };
  if (rawStyle) payload.style = rawStyle;
  if (title) payload.title = title;

  return proxyUpstreamBinary({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: "/api/chart_image",
    idToken: identity.idToken,
    body: payload,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
    fallbackContentType: "image/svg+xml",
  });
}

export async function generateFullReportPdf(
  identity: VerifiedBffIdentity,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<Response> {
  const kundaliId = requireNonEmptyString(rawBody, "kundali_id", 128);
  const rawYear = rawBody.target_year;
  const payload: Record<string, unknown> = { kundali_id: kundaliId };

  if (rawYear !== undefined && rawYear !== null) {
    if (
      typeof rawYear !== "number" ||
      !Number.isInteger(rawYear) ||
      rawYear < 1900 ||
      rawYear > 2200
    ) {
      throw new BffValidationError(
        400,
        "VALIDATION_ERROR",
        "Field 'target_year' must be an integer between 1900 and 2200.",
      );
    }
    payload.target_year = rawYear;
  }

  return proxyUpstreamBinary({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: "/api/full_report_pdf",
    idToken: identity.idToken,
    body: payload,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
    fallbackContentType: "application/pdf",
  });
}

const KUNDALI_ID_RE = /^[A-Za-z0-9_\-]{1,128}$/;

function assertValidKundaliIdParam(kundaliId: string): string {
  const clean = typeof kundaliId === "string" ? kundaliId.trim() : "";
  if (!clean || !KUNDALI_ID_RE.test(clean)) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "Invalid kundali_id parameter.");
  }
  return clean;
}

function rejectClientOwnerSpoofing(rawBody: Record<string, unknown>): void {
  if ("owner_uid" in rawBody || "user_id" in rawBody) {
    throw new BffValidationError(
      400,
      "VALIDATION_ERROR",
      "Client-supplied owner_uid or user_id is not permitted.",
    );
  }
}

export async function listKundalis(
  identity: VerifiedBffIdentity,
  query: { limit?: string; offset?: string },
  ctx: ServerCallContext,
): Promise<KundaliListResponse> {
  const params = new URLSearchParams();
  if (query.limit !== undefined) {
    const parsed = Number.parseInt(query.limit, 10);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 50) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Query 'limit' must be between 1 and 50.");
    }
    params.set("limit", String(parsed));
  }
  if (query.offset !== undefined) {
    const parsed = Number.parseInt(query.offset, 10);
    if (!Number.isFinite(parsed) || parsed < 0) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Query 'offset' must be >= 0.");
    }
    params.set("offset", String(parsed));
  }
  const qs = params.toString();
  return callUpstreamJson<KundaliListResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/kundalis${qs ? `?${qs}` : ""}`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function getKundaliById(
  identity: VerifiedBffIdentity,
  kundaliId: string,
  ctx: ServerCallContext,
): Promise<KundaliResponse> {
  const cleanId = assertValidKundaliIdParam(kundaliId);
  return callUpstreamJson<KundaliResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/kundalis/${encodeURIComponent(cleanId)}`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function updateKundali(
  identity: VerifiedBffIdentity,
  kundaliId: string,
  rawBody: Record<string, unknown>,
  ctx: ServerCallContext,
): Promise<KundaliResponse> {
  const cleanId = assertValidKundaliIdParam(kundaliId);
  rejectClientOwnerSpoofing(rawBody);

  const payload: Record<string, unknown> = {};
  const name = optionalString(rawBody, "name", 100);
  const dob = optionalString(rawBody, "dob", 10);
  const time = optionalString(rawBody, "time", 5);
  const place = optionalString(rawBody, "place", 200);
  const timezone = optionalString(rawBody, "timezone", 100);
  const gender = parseOptionalGender(rawBody);

  if (name) payload.name = name;
  if (dob !== undefined) {
    if (!DATE_RE.test(dob)) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'dob' must be YYYY-MM-DD.");
    }
    payload.dob = dob;
  }
  if (time !== undefined) {
    if (!TIME_RE.test(time)) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'time' must be HH:MM (24h).");
    }
    payload.time = time;
  }
  if (place !== undefined) {
    if (place.length < 2) {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'place' must be at least 2 characters.");
    }
    payload.place = place;
  }
  if (timezone !== undefined) payload.timezone = timezone;
  if (gender !== undefined) payload.gender = gender;
  if ("is_primary" in rawBody && rawBody.is_primary !== undefined) {
    if (typeof rawBody.is_primary !== "boolean") {
      throw new BffValidationError(400, "VALIDATION_ERROR", "Field 'is_primary' must be a boolean.");
    }
    payload.is_primary = rawBody.is_primary;
  }

  if (Object.keys(payload).length === 0) {
    throw new BffValidationError(400, "VALIDATION_ERROR", "At least one updatable field is required.");
  }

  return callUpstreamJson<KundaliResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/kundalis/${encodeURIComponent(cleanId)}`,
    method: "PATCH",
    idToken: identity.idToken,
    body: payload,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function deleteKundali(
  identity: VerifiedBffIdentity,
  kundaliId: string,
  ctx: ServerCallContext,
): Promise<KundaliDeleteResponse> {
  const cleanId = assertValidKundaliIdParam(kundaliId);
  return callUpstreamJson<KundaliDeleteResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/kundalis/${encodeURIComponent(cleanId)}`,
    method: "DELETE",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function getKundaliHistory(
  identity: VerifiedBffIdentity,
  kundaliId: string,
  ctx: ServerCallContext,
): Promise<KundaliHistoryResponse> {
  const cleanId = assertValidKundaliIdParam(kundaliId);
  return callUpstreamJson<KundaliHistoryResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/kundalis/${encodeURIComponent(cleanId)}/history`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

const DOMAIN_REPORT_COLLECTION_KEYS: Record<AstroDomainReportType, string> = {
  loyalty: "loyalty",
  marriage: "marriage",
  career: "career",
  health: "health",
  wealth: "wealth",
  children: "children",
  education: "education",
  spirituality: "spirituality",
  "life-overview": "life_overview",
};

export async function getSavedDomainReport(
  identity: VerifiedBffIdentity,
  reportType: string,
  recordId: string,
  ctx: ServerCallContext,
): Promise<DomainReportResponse> {
  const rawNormalized = reportType.trim().toLowerCase();
  const mappedKey =
    rawNormalized === "life_overview"
      ? "life_overview"
      : DOMAIN_REPORT_COLLECTION_KEYS[rawNormalized as AstroDomainReportType];
  if (!mappedKey) {
    throw new BffValidationError(404, "REPORT_TYPE_NOT_FOUND", "Unsupported domain report.");
  }
  const cleanRecordId = assertValidKundaliIdParam(recordId);
  return callUpstreamJson<DomainReportResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/reports/${encodeURIComponent(mappedKey)}/${encodeURIComponent(cleanRecordId)}`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}

export async function getSavedDomainReportPdf(
  identity: VerifiedBffIdentity,
  reportType: string,
  recordId: string,
  ctx: ServerCallContext,
): Promise<Response> {
  const rawNormalized = reportType.trim().toLowerCase();
  const mappedKey =
    rawNormalized === "life_overview"
      ? "life_overview"
      : DOMAIN_REPORT_COLLECTION_KEYS[rawNormalized as AstroDomainReportType];
  if (!mappedKey) {
    throw new BffValidationError(404, "REPORT_TYPE_NOT_FOUND", "Unsupported domain report.");
  }
  const cleanRecordId = assertValidKundaliIdParam(recordId);
  return proxyUpstreamBinary({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/reports/${encodeURIComponent(mappedKey)}/${encodeURIComponent(cleanRecordId)}/pdf`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
    fallbackContentType: "application/pdf",
  });
}

export async function getSavedMatchingReport(
  identity: VerifiedBffIdentity,
  matchingId: string,
  ctx: ServerCallContext,
): Promise<MatchingReportResponse> {
  const cleanMatchingId = assertValidKundaliIdParam(matchingId);
  return callUpstreamJson<MatchingReportResponse>({
    service: "astro_engine",
    baseUrl: ctx.baseUrl ?? getAstroEngineBaseUrl(),
    path: `/api/matchings/${encodeURIComponent(cleanMatchingId)}`,
    method: "GET",
    idToken: identity.idToken,
    timeoutMs: ctx.timeoutMs ?? getUpstreamTimeoutMs(),
    correlationId: ctx.correlationId,
    clientSignal: ctx.signal,
    fetchImpl: ctx.fetchImpl,
  });
}
