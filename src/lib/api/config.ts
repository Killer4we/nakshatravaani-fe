/**
 * Central place for API-related environment config. Backend base URL is the
 * only thing required right now — endpoints/payloads get added as the
 * backend contract is shared.
 */
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";
