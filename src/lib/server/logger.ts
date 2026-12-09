import "server-only";

export type BffLogLevel = "info" | "warn" | "error";

export interface BffLogFields {
  level: BffLogLevel;
  scope: "bff_auth" | "bff_upstream" | "bff_route";
  service?: "orchestrator" | "astro_engine" | "session";
  method?: string;
  path?: string;
  status?: number;
  durationMs?: number;
  correlationId?: string;
  code?: string;
}

/**
 * Structured metadata-only server logger.
 * Never logs headers, cookies, tokens, emails, UIDs, or birth/chart payloads.
 */
export function logBffEvent(fields: BffLogFields): void {
  const entry = {
    ts: new Date().toISOString(),
    ...fields,
  };
  const line = JSON.stringify(entry);
  if (fields.level === "error") {
    console.error(line);
  } else if (fields.level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}
