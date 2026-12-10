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

export const CHAT_RESPONSE_STYLES = ["plain_english", "with_astrology"] as const;
export type ChatResponseStyle = (typeof CHAT_RESPONSE_STYLES)[number];

export interface SessionStartRequest {
  session_id: string;
  matching_id?: string | null;
  kundali_id?: string | null;
  response_style?: ChatResponseStyle;
}

export interface SessionRecord {
  session_id: string;
  user_id: string;
  kundali_id?: string | null;
  pinned_snapshot_id: string;
  snapshot_version: number;
  matching_id?: string | null;
  response_style?: ChatResponseStyle;
  title?: string | null;
  last_message_preview?: string | null;
  turn_count?: number;
  last_message_at?: string | null;
  trust_stage?: string;
  conversation_state?: string;
  [key: string]: unknown;
}

export interface ChatSessionSummary {
  session_id: string;
  kundali_id?: string | null;
  matching_id?: string | null;
  response_style: ChatResponseStyle;
  title: string;
  last_message_preview: string;
  turn_count: number;
  active_domain?: string | null;
  conversation_state?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  last_message_at?: string | null;
}

export interface ChatSessionListResponse {
  status: string;
  sessions: ChatSessionSummary[];
  total: number;
  limit: number;
  offset: number;
}

export interface ChatPersistedMessage {
  seq: number;
  role: "user" | "assistant" | string;
  content: string;
  response_style?: ChatResponseStyle;
  created_at?: string | null;
}

export interface ChatSessionDetailResponse {
  status: string;
  session: ChatSessionSummary;
  messages: ChatPersistedMessage[];
  total_messages: number;
  limit: number;
  offset: number;
}

export interface ChatSessionUpdateRequest {
  response_style: ChatResponseStyle;
}

export interface ChatSessionUpdateResponse {
  status: string;
  session: ChatSessionSummary;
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
  response_style?: ChatResponseStyle;
  event_location?: ChatEventLocation | null;
  correlation_id?: string | null;
  idempotency_key?: string | null;
}

export interface ChatMessageResponse {
  status: string;
  response: string;
  response_style?: ChatResponseStyle;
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

export interface KundaliSummaryItem {
  kundali_id: string;
  name?: string | null;
  dob?: string | null;
  time?: string | null;
  place?: string | null;
  timezone?: string | null;
  gender?: string | null;
  ascendant_sign?: string | null;
  moon_sign?: string | null;
  is_primary?: boolean;
  revision?: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface KundaliListResponse {
  items: KundaliSummaryItem[];
  total: number;
  limit: number;
  offset: number;
}

export interface KundaliUpdateInput {
  name?: string;
  dob?: string;
  time?: string;
  place?: string;
  timezone?: string;
  gender?: "M" | "F";
  is_primary?: boolean;
}

export interface KundaliDeleteResponse {
  deleted: boolean;
  kundali_id: string;
  cascade_deleted?: Record<string, number>;
}

export interface KundaliHistoryResponse {
  kundali_id: string;
  summary: KundaliSummaryItem;
  divisional_charts: Array<{ chart: string; record_id: string; created_at?: string | null }>;
  reports: Array<{
    report_type: string;
    record_id: string;
    score?: number | null;
    label?: string | null;
    created_at?: string | null;
  }>;
  matchings: Array<{
    matching_id: string;
    kundali_id_1: string;
    kundali_id_2: string;
    total_score?: number | null;
    percentage?: number | null;
    verdict?: string | null;
    created_at?: string | null;
  }>;
}

export const NARRATIVE_LANGUAGES = ["en", "hi", "hinglish"] as const;
export type NarrativeLanguage = (typeof NARRATIVE_LANGUAGES)[number];

export const NARRATIVE_STYLE_MODES = ["plain_english", "with_astrology"] as const;
export type NarrativeStyleMode = (typeof NARRATIVE_STYLE_MODES)[number];

export const NARRATIVE_ENABLED_DOMAIN_TYPES = [
  "career",
  "marriage",
  "life-overview",
  "wealth",
  "education",
  "children",
  "spirituality",
  "loyalty",
  "health",
] as const;

export type NarrativeTargetType = AstroDomainReportType | "matching";

export interface NarrativeSections {
  headline: string;
  deterministic_facts: string[];
  astrological_interpretation: string[];
  practical_guidance: string[];
  uncertainty_and_limitations: string[];
  summary: string;
}

export interface NarrativeTokenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export interface ReportNarrativeRequest {
  language?: NarrativeLanguage;
  style_mode?: NarrativeStyleMode;
}

export interface ReportNarrativeResponse {
  narrative_id: string;
  report_id: string;
  report_type: string;
  kundali_id?: string | null;
  matching_id?: string | null;
  kundali_id_1?: string | null;
  kundali_id_2?: string | null;
  source_report_version: string;
  source_report_hash: string;
  engine_version: string;
  prompt_version: string;
  model_id: string;
  language: NarrativeLanguage;
  style_mode: NarrativeStyleMode;
  safety_policy_version: string;
  schema_version: string;
  cache_key: string;
  cache_hit: boolean;
  regenerated: boolean;
  regeneration_seq: number;
  generation_status: string;
  narrative: NarrativeSections;
  token_usage: NarrativeTokenUsage;
  generation_duration_ms: number;
  created_at: string;
  updated_at: string;
}
