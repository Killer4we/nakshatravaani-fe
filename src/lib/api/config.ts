/**
 * Browser API config.
 *
 * All browser requests MUST target same-origin Next.js BFF routes under `/api/*`.
 * Upstream backend URLs (`ORCHESTRATOR_API_URL`, `ASTRO_ENGINE_API_URL`) live
 * strictly on the server in `src/lib/server/env.ts` and are never exposed here.
 */
export const BFF_API_PREFIX = "/api" as const;
