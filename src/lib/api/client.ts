import { auth } from "@/lib/firebase/client";
import type { ChatStreamEvent } from "./types";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export type TokenProvider = (forceRefresh?: boolean) => Promise<string | null>;

export interface ApiClientDeps {
  getIdToken?: TokenProvider;
  fetchImpl?: typeof fetch;
}

export type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  timeoutMs?: number;
};

const DEFAULT_TOKEN_PROVIDER: TokenProvider = async (forceRefresh = false) => {
  if (!auth?.currentUser) {
    return null;
  }
  return auth.currentUser.getIdToken(forceRefresh);
};

function assertSameOriginBffPath(path: string): string {
  const trimmed = path.trim();
  if (!trimmed.startsWith("/api/") || trimmed.startsWith("//")) {
    throw new ApiError(
      400,
      "Browser requests must target same-origin /api/* routes only.",
      "INVALID_BFF_PATH",
    );
  }
  return trimmed;
}

function buildCombinedSignal(timeoutMs?: number, outerSignal?: AbortSignal | null): AbortSignal | undefined {
  const signals: AbortSignal[] = [];
  if (outerSignal) {
    signals.push(outerSignal);
  }
  if (typeof timeoutMs === "number" && Number.isFinite(timeoutMs) && timeoutMs > 0) {
    signals.push(AbortSignal.timeout(timeoutMs));
  }
  if (signals.length === 0) return undefined;
  if (signals.length === 1) return signals[0];
  return AbortSignal.any(signals);
}

async function parseErrorResponse(res: Response): Promise<{ message: string; code?: string }> {
  const raw = await res.text().catch(() => "");
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as { error?: unknown; detail?: unknown; message?: unknown; code?: unknown };
      const msg =
        (typeof parsed.error === "string" && parsed.error) ||
        (typeof parsed.detail === "string" && parsed.detail) ||
        (typeof parsed.message === "string" && parsed.message) ||
        res.statusText;
      const code = typeof parsed.code === "string" ? parsed.code : undefined;
      return { message: msg || res.statusText || "Request failed", code };
    } catch {
      return { message: raw.slice(0, 300) || res.statusText || "Request failed" };
    }
  }
  return { message: res.statusText || "Request failed" };
}

function parseSseBlock(block: string): ChatStreamEvent | null {
  const lines = block.split(/\r?\n/);
  let eventName = "message";
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(":")) continue;
    const colonIdx = line.indexOf(":");
    const field = colonIdx === -1 ? line : line.slice(0, colonIdx);
    let value = colonIdx === -1 ? "" : line.slice(colonIdx + 1);
    if (value.startsWith(" ")) value = value.slice(1);

    if (field === "event") {
      eventName = value || "message";
    } else if (field === "data") {
      dataLines.push(value);
    }
  }

  if (dataLines.length === 0) return null;
  return { event: eventName, data: dataLines.join("\n") };
}

export function createApiClient(deps: ApiClientDeps = {}) {
  const getToken = deps.getIdToken ?? DEFAULT_TOKEN_PROVIDER;
  const fetchFn = deps.fetchImpl ?? fetch;

  async function executeFetch(
    path: string,
    options: RequestOptions,
    acceptHeader: string,
  ): Promise<Response> {
    const safePath = assertSameOriginBffPath(path);
    const { body, headers, timeoutMs, signal, ...rest } = options;

    const sendWithToken = async (token: string | null): Promise<Response> => {
      const mergedHeaders = new Headers(headers);
      if (!mergedHeaders.has("Content-Type") && body !== undefined) {
        mergedHeaders.set("Content-Type", "application/json");
      }
      if (!mergedHeaders.has("Accept")) {
        mergedHeaders.set("Accept", acceptHeader);
      }
      if (token) {
        mergedHeaders.set("Authorization", `Bearer ${token}`);
      }
      // Browser clients must never emit X-Internal-Token
      mergedHeaders.delete("X-Internal-Token");

      return fetchFn(safePath, {
        ...rest,
        credentials: "same-origin",
        headers: mergedHeaders,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: buildCombinedSignal(timeoutMs, signal),
      });
    };

    let res = await sendWithToken(await getToken(false));
    if (res.status === 401) {
      const refreshed = await getToken(true);
      if (refreshed) {
        res = await sendWithToken(refreshed);
      }
    }

    if (!res.ok) {
      const { message, code } = await parseErrorResponse(res);
      throw new ApiError(res.status, message, code);
    }

    return res;
  }

  async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const res = await executeFetch(path, options, "application/json");
    if (res.status === 204) {
      return undefined as T;
    }
    return (await res.json()) as T;
  }

  async function requestText(path: string, options: RequestOptions = {}): Promise<string> {
    const res = await executeFetch(path, options, "image/svg+xml, text/plain");
    return await res.text();
  }

  async function requestBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
    const res = await executeFetch(path, options, "application/pdf, application/octet-stream");
    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    if (
      contentType.includes("application/json") ||
      contentType.includes("text/html") ||
      contentType.includes("text/plain")
    ) {
      throw new ApiError(
        502,
        "Expected a PDF document but received an unexpected response format.",
        "INVALID_PDF_CONTENT_TYPE",
      );
    }
    const blob = await res.blob();
    if (blob.size === 0) {
      throw new ApiError(502, "Generated PDF document was empty.", "EMPTY_PDF_RESPONSE");
    }
    return blob;
  }

  async function* streamSse(
    path: string,
    body?: unknown,
    options: Omit<RequestOptions, "body" | "method"> = {},
  ): AsyncGenerator<ChatStreamEvent, void, void> {
    const res = await executeFetch(
      path,
      { ...options, method: "POST", body },
      "text/event-stream",
    );

    if (!res.body) {
      throw new ApiError(502, "Streaming response body missing.", "EMPTY_STREAM_BODY");
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let boundaryMatch: RegExpExecArray | null;
        while ((boundaryMatch = /\r?\n\r?\n/.exec(buffer)) !== null) {
          const boundaryIndex = boundaryMatch.index;
          const boundaryLen = boundaryMatch[0].length;
          const rawEvent = buffer.slice(0, boundaryIndex);
          buffer = buffer.slice(boundaryIndex + boundaryLen);

          const parsed = parseSseBlock(rawEvent);
          if (parsed) {
            yield parsed;
          }
        }
      }

      const trailing = buffer + decoder.decode();
      if (trailing.trim()) {
        const parsed = parseSseBlock(trailing);
        if (parsed) {
          yield parsed;
        }
      }
    } finally {
      await reader.cancel().catch(() => undefined);
    }
  }

  return {
    get: <T>(path: string, options?: RequestOptions) =>
      requestJson<T>(path, { ...options, method: "GET" }),
    post: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      requestJson<T>(path, { ...options, method: "POST", body }),
    put: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      requestJson<T>(path, { ...options, method: "PUT", body }),
    patch: <T>(path: string, body?: unknown, options?: RequestOptions) =>
      requestJson<T>(path, { ...options, method: "PATCH", body }),
    delete: <T>(path: string, options?: RequestOptions) =>
      requestJson<T>(path, { ...options, method: "DELETE" }),
    postText: (path: string, body?: unknown, options?: RequestOptions) =>
      requestText(path, { ...options, method: "POST", body }),
    postBlob: (path: string, body?: unknown, options?: RequestOptions) =>
      requestBlob(path, { ...options, method: "POST", body }),
    getBlob: (path: string, options?: RequestOptions) =>
      requestBlob(path, { ...options, method: "GET" }),
    streamSse,
  };
}

export const apiClient = createApiClient();
