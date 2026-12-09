/**
 * Typed request & response contracts matching verified backend schemas:
 * - Orchestrator (:8001): `app/api/endpoints/chat.py`, `app/api/endpoints/reports.py`
 * - Astro Engine (:8002): `app/models/input_models.py`, `routes_charts.py`,
 *   `routes_reports.py`, `routes_matching.py`
 */

export const ORCHESTRATOR_REPORT_TYPES = [
  "career",
  "relationship",
  "forecast",
  "compatibility",
] as const;

export type OrchestratorReportType = (typeof ORCHESTRATOR_REPORT_TYPES)[number];

export const DIVISIONAL_CHART_CODES = [
  "d2",
  "d3",
  "d4",
  "d5",
  "d6",
  "d7",
  "d8",
  "d9",
  "d10",
  "d11",
  "d12",
  "d16",
  "d20",
  "d24",
  "d27",
  "d30",
  "d40",
  "d45",
  "d60",
] as const;

export type DivisionalChartCode = (typeof DIVISIONAL_CHART_CODES)[number];

export const ASTRO_DOMAIN_REPORT_PATHS = {
  loyalty: "/api/loyalty_report",
  marriage: "/api/marriage_report",
  career: "/api/career_report",
  health: "/api/health_report",
  wealth: "/api/wealth_report",
  children: "/api/children_report",
  education: "/api/education_report",
  spirituality: "/api/spirituality_report",
  "life-overview": "/api/life_overview",
} as const;

export type AstroDomainReportType = keyof typeof ASTRO_DOMAIN_REPORT_PATHS;

export const ASTRO_ANALYSIS_PATHS = {
  "general-yogas": "/api/general_yogas",
  "arudha-padas": "/api/arudha_padas",
  remedies: "/api/remedies",
} as const;

export type AstroAnalysisKind = keyof typeof ASTRO_ANALYSIS_PATHS;

// ── Orchestrator (:8001) DTOs ────────────────────────────────────────────────

export interface SessionStartRequest {
  session_id: string;
  matching_id?: string | null;
  kundali_id?: string | null;
}

export interface SessionRecord {
  session_id: string;
  user_id: string;
  kundali_id?: string | null;
  pinned_snapshot_id: string;
  snapshot_version: number;
  matching_id?: string | null;
  trust_stage?: string;
  conversation_state?: string;
  [key: string]: unknown;
}

export interface SessionStartResponse {
  status: string;
  session: SessionRecord;
}

export interface ChatEventLocation {
  place?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
  elevation_m?: number;
  [key: string]: unknown;
}

export interface ChatMessageRequest {
  session_id: string;
  message: string;
  event_location?: ChatEventLocation | null;
  correlation_id?: string | null;
  idempotency_key?: string | null;
}

export interface ChatMessageResponse {
  status: string;
  response: string;
  session_state: string;
  correlation_id: string;
  idempotent_replay?: boolean;
}

export interface ChatStreamEvent {
  event: string;
  data: string;
}

export interface OrchestratorReportRequest {
  kundali_id?: string | null;
}

export interface OrchestratorReportResponse {
  status: string;
  report_type: OrchestratorReportType;
  content: string;
}

// ── Astro Engine (:8002) DTOs ────────────────────────────────────────────────

export type NativeGender = "M" | "F";

export interface KundaliByBirthDataInput {
  name: string;
  dob: string; // YYYY-MM-DD
  time: string; // HH:MM (24h)
  place: string;
  timezone?: string | null;
  gender?: NativeGender;
}

export interface KundaliByIdInput {
  kundali_id: string;
  gender?: NativeGender;
}

export type KundaliInput = KundaliByBirthDataInput | KundaliByIdInput;

export interface DivisionalChartInput {
  kundali_id: string;
}

export interface MatchingInput {
  kundali_id_1: string;
  kundali_id_2: string;
}

export type ChartImageStyle = "south_indian" | "north_indian";

export interface ChartImageInput {
  kundali_id: string;
  style?: ChartImageStyle;
  title?: string | null;
}

export interface FullReportPdfInput {
  kundali_id: string;
  target_year?: number | null;
}

export interface KundaliMeta {
  _id?: string;
  name?: string;
  dob?: string;
  time?: string;
  place?: string;
  lat?: number;
  lon?: number;
  julian_day?: number;
  gender?: string;
  chart_type?: string;
  kundali_id?: string;
  [key: string]: unknown;
}

export interface KundaliResponse {
  meta: KundaliMeta;
  planets: Record<string, unknown>;
  houses: Record<string, unknown>;
  [key: string]: unknown;
}

export interface DivisionalChartResponse {
  meta: KundaliMeta;
  planets: Record<string, unknown>;
  houses: Record<string, unknown>;
  [key: string]: unknown;
}

export interface DomainReportResponse {
  meta?: Record<string, unknown>;
  overall_score?: number;
  score?: number;
  [key: string]: unknown;
}

export interface MatchingReportResponse {
  meta?: Record<string, unknown>;
  overall_score?: number;
  total_score?: number;
  [key: string]: unknown;
}

export interface AstroAnalysisResponse {
  meta?: Record<string, unknown>;
  [key: string]: unknown;
}
