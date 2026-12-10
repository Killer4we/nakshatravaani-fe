import "server-only";
import { logBffEvent } from "./logger";

export type UpstreamServiceName = "orchestrator" | "astro_engine";

export class UpstreamServiceError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "UpstreamServiceError";
  }
}

export type UpstreamMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface UpstreamCallOptions {
  service: UpstreamServiceName;
  baseUrl: string;
  path: string;
  method?: UpstreamMethod;
  idToken: string;
  body?: unknown;
  timeoutMs: number;
  correlationId: string;
  clientSignal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

const REDACT_PATTERN =
  /(Bearer\s+[A-Za-z0-9._\-]+|AIza[0-9A-Za-z\-_]{10,}|-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----)/g;

function sanitizeUpstreamText(raw: string): string {
  return raw.replace(REDACT_PATTERN, "[REDACTED]").trim().slice(0, 300);
}

function buildCombinedSignal(timeoutMs: number, clientSignal?: AbortSignal): AbortSignal {
  const timeoutSig = AbortSignal.timeout(timeoutMs);
  if (!clientSignal) {
    return timeoutSig;
  }
  return AbortSignal.any([timeoutSig, clientSignal]);
}

function buildSafeUpstreamHeaders(
  idToken: string,
  accept: string,
  correlationId: string,
  includeJsonContentType = true,
): Record<string, string> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${idToken}`,
    Accept: accept,
    "X-Correlation-Id": correlationId,
  };
  if (includeJsonContentType) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}

async function mapFailedUpstreamResponse(
  res: Response,
  service: UpstreamServiceName,
  path: string,
  durationMs: number,
  correlationId: string,
  method: UpstreamMethod = "POST",
): Promise<UpstreamServiceError> {
  const rawText = await res.text().catch(() => "");
  let parsedDetail = "";

  if (rawText) {
    try {
      const json = JSON.parse(rawText) as { detail?: unknown; error?: unknown; message?: unknown };
      if (typeof json.detail === "string") parsedDetail = json.detail;
      else if (typeof json.error === "string") parsedDetail = json.error;
      else if (typeof json.message === "string") parsedDetail = json.message;
      else parsedDetail = rawText;
    } catch {
      parsedDetail = rawText;
    }
  }

  const isClientError = res.status >= 400 && res.status < 500;
  const safeMessage = isClientError
    ? sanitizeUpstreamText(parsedDetail) || res.statusText || "Request rejected."
    : "Upstream service error.";

  const code =
    res.status === 401
      ? "UPSTREAM_UNAUTHORIZED"
      : res.status === 403
        ? "UPSTREAM_FORBIDDEN"
        : res.status === 404
          ? "UPSTREAM_NOT_FOUND"
          : isClientError
            ? "UPSTREAM_CLIENT_ERROR"
            : "UPSTREAM_ERROR";

  logBffEvent({
    level: res.status >= 500 ? "error" : "warn",
    scope: "bff_upstream",
    service,
    method,
    path,
    status: res.status,
    durationMs,
    correlationId,
    code,
  });

  return new UpstreamServiceError(res.status, code, safeMessage);
}

function mapFetchException(
  err: unknown,
  service: UpstreamServiceName,
  path: string,
  durationMs: number,
  correlationId: string,
  clientSignal?: AbortSignal,
  method: UpstreamMethod = "POST",
): UpstreamServiceError {
  if (clientSignal?.aborted) {
    logBffEvent({
      level: "warn",
      scope: "bff_upstream",
      service,
      method,
      path,
      status: 499,
      durationMs,
      correlationId,
      code: "CLIENT_ABORTED",
    });
    return new UpstreamServiceError(499, "CLIENT_ABORTED", "Request cancelled.");
  }

  const errName = err instanceof Error ? err.name : "Error";
  if (errName === "TimeoutError" || errName === "AbortError") {
    logBffEvent({
      level: "warn",
      scope: "bff_upstream",
      service,
      method,
      path,
      status: 504,
      durationMs,
      correlationId,
      code: "UPSTREAM_TIMEOUT",
    });
    return new UpstreamServiceError(504, "UPSTREAM_TIMEOUT", "Upstream request timed out.");
  }

  logBffEvent({
    level: "error",
    scope: "bff_upstream",
    service,
    method,
    path,
    status: 502,
    durationMs,
    correlationId,
    code: "UPSTREAM_UNREACHABLE",
  });
  return new UpstreamServiceError(502, "UPSTREAM_UNREACHABLE", "Upstream service unavailable.");
}

export async function callUpstreamJson<TRes>(opts: UpstreamCallOptions): Promise<TRes> {
  const startedAt = Date.now();
  const fetchFn = opts.fetchImpl ?? fetch;
  const signal = buildCombinedSignal(opts.timeoutMs, opts.clientSignal);
  const method: UpstreamMethod = opts.method ?? "POST";
  const hasBody = method !== "GET" && method !== "DELETE" && opts.body !== undefined;

  let res: Response;
  try {
    res = await fetchFn(`${opts.baseUrl}${opts.path}`, {
      method,
      headers: buildSafeUpstreamHeaders(opts.idToken, "application/json", opts.correlationId, hasBody),
      ...(hasBody ? { body: JSON.stringify(opts.body) } : {}),
      signal,
      cache: "no-store",
    });
  } catch (err) {
    throw mapFetchException(
      err,
      opts.service,
      opts.path,
      Date.now() - startedAt,
      opts.correlationId,
      opts.clientSignal,
      method,
    );
  }

  const durationMs = Date.now() - startedAt;
  if (!res.ok) {
    throw await mapFailedUpstreamResponse(
      res,
      opts.service,
      opts.path,
      durationMs,
      opts.correlationId,
      method,
    );
  }

  logBffEvent({
    level: "info",
    scope: "bff_upstream",
    service: opts.service,
    method,
    path: opts.path,
    status: res.status,
    durationMs,
    correlationId: opts.correlationId,
  });

  return (await res.json()) as TRes;
}

export async function proxyUpstreamSse(opts: UpstreamCallOptions): Promise<Response> {
  const startedAt = Date.now();
  const fetchFn = opts.fetchImpl ?? fetch;
  const signal = buildCombinedSignal(opts.timeoutMs, opts.clientSignal);

  let res: Response;
  try {
    res = await fetchFn(`${opts.baseUrl}${opts.path}`, {
      method: "POST",
      headers: buildSafeUpstreamHeaders(opts.idToken, "text/event-stream", opts.correlationId),
      body: JSON.stringify(opts.body),
      signal,
      cache: "no-store",
    });
  } catch (err) {
    throw mapFetchException(
      err,
      opts.service,
      opts.path,
      Date.now() - startedAt,
      opts.correlationId,
      opts.clientSignal,
    );
  }

  const durationMs = Date.now() - startedAt;
  if (!res.ok) {
    throw await mapFailedUpstreamResponse(
      res,
      opts.service,
      opts.path,
      durationMs,
      opts.correlationId,
    );
  }

  if (!res.body) {
    throw new UpstreamServiceError(502, "EMPTY_STREAM_BODY", "Upstream SSE stream was empty.");
  }

  logBffEvent({
    level: "info",
    scope: "bff_upstream",
    service: opts.service,
    method: "POST",
    path: opts.path,
    status: res.status,
    durationMs,
    correlationId: opts.correlationId,
  });

  // Pass ReadableStream directly without buffering the entire SSE response
  return new Response(res.body, {
    status: res.status,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
      "X-Correlation-Id": opts.correlationId,
    },
  });
}

export async function proxyUpstreamBinary(
  opts: UpstreamCallOptions & { fallbackContentType: string },
): Promise<Response> {
  const startedAt = Date.now();
  const fetchFn = opts.fetchImpl ?? fetch;
  const signal = buildCombinedSignal(opts.timeoutMs, opts.clientSignal);
  const method: UpstreamMethod = opts.method ?? "POST";
  const hasBody = method !== "GET" && method !== "DELETE" && opts.body !== undefined;

  let res: Response;
  try {
    res = await fetchFn(`${opts.baseUrl}${opts.path}`, {
      method,
      headers: buildSafeUpstreamHeaders(
        opts.idToken,
        opts.fallbackContentType,
        opts.correlationId,
        hasBody,
      ),
      ...(hasBody ? { body: JSON.stringify(opts.body) } : {}),
      signal,
      cache: "no-store",
    });
  } catch (err) {
    throw mapFetchException(
      err,
      opts.service,
      opts.path,
      Date.now() - startedAt,
      opts.correlationId,
      opts.clientSignal,
      method,
    );
  }

  const durationMs = Date.now() - startedAt;
  if (!res.ok) {
    throw await mapFailedUpstreamResponse(
      res,
      opts.service,
      opts.path,
      durationMs,
      opts.correlationId,
      method,
    );
  }

  logBffEvent({
    level: "info",
    scope: "bff_upstream",
    service: opts.service,
    method,
    path: opts.path,
    status: res.status,
    durationMs,
    correlationId: opts.correlationId,
  });

  const headers = new Headers({
    "Content-Type": res.headers.get("content-type") || opts.fallbackContentType,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "X-Correlation-Id": opts.correlationId,
  });

  const rawDisposition = res.headers.get("content-disposition");
  if (rawDisposition) {
    headers.set("Content-Disposition", rawDisposition.replace(/[\r\n]/g, ""));
  }

  return new Response(res.body, {
    status: res.status,
    headers,
  });
}
