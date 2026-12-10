import { apiClient, type RequestOptions } from "./client";
import { endpoints } from "./endpoints";
import type {
  AstroAnalysisKind,
  AstroAnalysisResponse,
  AstroDomainReportType,
  ChartImageInput,
  ChatMessageRequest,
  ChatMessageResponse,
  ChatResponseStyle,
  ChatSessionDetailResponse,
  ChatSessionListResponse,
  ChatSessionUpdateResponse,
  ChatStreamEvent,
  DivisionalChartCode,
  DivisionalChartInput,
  DivisionalChartResponse,
  DomainReportResponse,
  FullReportPdfInput,
  KundaliHistoryResponse,
  KundaliInput,
  KundaliResponse,
  MatchingInput,
  MatchingReportResponse,
  NarrativeLanguage,
  NarrativeStyleMode,
  OrchestratorReportRequest,
  OrchestratorReportResponse,
  OrchestratorReportType,
  ReportNarrativeRequest,
  ReportNarrativeResponse,
  SessionStartRequest,
  SessionStartResponse,
} from "./types";

type ClientCallOptions = Omit<RequestOptions, "body" | "method">;

export const chatApi = {
  startSession: (payload: SessionStartRequest, options?: ClientCallOptions) =>
    apiClient.post<SessionStartResponse>(endpoints.chat.startSession, payload, options),

  sendMessage: (payload: ChatMessageRequest, options?: ClientCallOptions) =>
    apiClient.post<ChatMessageResponse>(endpoints.chat.message, payload, options),

  streamMessage: (
    payload: ChatMessageRequest,
    options?: ClientCallOptions,
  ): AsyncGenerator<ChatStreamEvent, void, void> =>
    apiClient.streamSse(endpoints.chat.stream, payload, options),

  listSessions: (
    params?: { limit?: number; offset?: number; kundali_id?: string | null; matching_id?: string | null },
    options?: ClientCallOptions,
  ) => {
    const sp = new URLSearchParams();
    if (params?.limit !== undefined) sp.set("limit", String(params.limit));
    if (params?.offset !== undefined) sp.set("offset", String(params.offset));
    if (params?.kundali_id) sp.set("kundali_id", params.kundali_id);
    if (params?.matching_id) sp.set("matching_id", params.matching_id);
    const qs = sp.toString();
    return apiClient.get<ChatSessionListResponse>(
      `${endpoints.chat.sessions}${qs ? `?${qs}` : ""}`,
      options,
    );
  },

  getSession: (
    sessionId: string,
    params?: { limit?: number; offset?: number },
    options?: ClientCallOptions,
  ) => {
    const sp = new URLSearchParams();
    if (params?.limit !== undefined) sp.set("limit", String(params.limit));
    if (params?.offset !== undefined) sp.set("offset", String(params.offset));
    const qs = sp.toString();
    return apiClient.get<ChatSessionDetailResponse>(
      `${endpoints.chat.sessionDetail(sessionId)}${qs ? `?${qs}` : ""}`,
      options,
    );
  },

  updateSessionStyle: (
    sessionId: string,
    responseStyle: ChatResponseStyle,
    options?: ClientCallOptions,
  ) =>
    apiClient.patch<ChatSessionUpdateResponse>(
      endpoints.chat.sessionDetail(sessionId),
      { response_style: responseStyle },
      options,
    ),
};

export const orchestratorReportsApi = {
  generate: (
    reportType: OrchestratorReportType,
    payloadOrOptions?: OrchestratorReportRequest | ClientCallOptions,
    maybeOptions?: ClientCallOptions,
  ) => {
    const isPayload =
      payloadOrOptions !== undefined &&
      ("kundali_id" in payloadOrOptions || maybeOptions !== undefined);
    const payload = isPayload ? (payloadOrOptions as OrchestratorReportRequest) : {};
    const options = isPayload ? maybeOptions : (payloadOrOptions as ClientCallOptions | undefined);
    return apiClient.post<OrchestratorReportResponse>(
      endpoints.orchestratorReports.byType(reportType),
      payload,
      options,
    );
  },
};

export const astroApi = {
  generateKundali: (payload: KundaliInput, options?: ClientCallOptions) =>
    apiClient.post<KundaliResponse>(endpoints.astro.kundali, payload, options),

  getKundaliHistory: (kundaliId: string, options?: ClientCallOptions) =>
    apiClient.get<KundaliHistoryResponse>(endpoints.astro.kundaliHistory(kundaliId), options),

  generateDivisionalChart: (
    chart: DivisionalChartCode,
    payload: DivisionalChartInput,
    options?: ClientCallOptions,
  ) =>
    apiClient.post<DivisionalChartResponse>(
      endpoints.astro.divisional(chart),
      payload,
      options,
    ),

  generateDomainReport: (
    reportType: AstroDomainReportType,
    payload: DivisionalChartInput,
    options?: ClientCallOptions,
  ) =>
    apiClient.post<DomainReportResponse>(
      endpoints.astro.domainReport(reportType),
      payload,
      options,
    ),

  generateMatchingReport: (payload: MatchingInput, options?: ClientCallOptions) =>
    apiClient.post<MatchingReportResponse>(endpoints.astro.matching, payload, options),

  generateAnalysis: (
    kind: AstroAnalysisKind,
    payload: DivisionalChartInput,
    options?: ClientCallOptions,
  ) =>
    apiClient.post<AstroAnalysisResponse>(
      endpoints.astro.analysis(kind),
      payload,
      options,
    ),

  generateChartImageSvg: (payload: ChartImageInput, options?: ClientCallOptions) =>
    apiClient.postText(endpoints.astro.chartImage, payload, options),

  generateFullReportPdf: (payload: FullReportPdfInput, options?: ClientCallOptions) =>
    apiClient.postBlob(endpoints.astro.fullReportPdf, payload, options),

  getSavedDomainReport: (
    reportType: AstroDomainReportType,
    recordId: string,
    options?: ClientCallOptions,
  ) =>
    apiClient.get<DomainReportResponse>(
      endpoints.astro.savedDomainReport(reportType, recordId),
      options,
    ),

  getSavedDomainReportPdf: (
    reportType: AstroDomainReportType,
    recordId: string,
    options?: ClientCallOptions,
  ) =>
    apiClient.getBlob(
      endpoints.astro.savedDomainReportPdf(reportType, recordId),
      options,
    ),

  getSavedMatchingReport: (matchingId: string, options?: ClientCallOptions) =>
    apiClient.get<MatchingReportResponse>(
      endpoints.astro.savedMatching(matchingId),
      options,
    ),

  getReportNarrative: (
    reportType: AstroDomainReportType,
    recordId: string,
    params?: { language?: NarrativeLanguage; style_mode?: NarrativeStyleMode },
    options?: ClientCallOptions,
  ) => {
    const sp = new URLSearchParams();
    if (params?.language) sp.set("language", params.language);
    if (params?.style_mode) sp.set("style_mode", params.style_mode);
    const qs = sp.toString();
    return apiClient.get<ReportNarrativeResponse>(
      `${endpoints.astro.reportNarrative(reportType, recordId)}${qs ? `?${qs}` : ""}`,
      options,
    );
  },

  generateReportNarrative: (
    reportType: AstroDomainReportType,
    recordId: string,
    payload: ReportNarrativeRequest,
    options?: ClientCallOptions,
  ) =>
    apiClient.post<ReportNarrativeResponse>(
      endpoints.astro.reportNarrative(reportType, recordId),
      payload,
      options,
    ),

  regenerateReportNarrative: (
    reportType: AstroDomainReportType,
    recordId: string,
    payload: ReportNarrativeRequest,
    options?: ClientCallOptions,
  ) =>
    apiClient.post<ReportNarrativeResponse>(
      endpoints.astro.regenerateReportNarrative(reportType, recordId),
      payload,
      options,
    ),

  getMatchingNarrative: (
    matchingId: string,
    params?: { language?: NarrativeLanguage; style_mode?: NarrativeStyleMode },
    options?: ClientCallOptions,
  ) => {
    const sp = new URLSearchParams();
    if (params?.language) sp.set("language", params.language);
    if (params?.style_mode) sp.set("style_mode", params.style_mode);
    const qs = sp.toString();
    return apiClient.get<ReportNarrativeResponse>(
      `${endpoints.astro.matchingNarrative(matchingId)}${qs ? `?${qs}` : ""}`,
      options,
    );
  },

  generateMatchingNarrative: (
    matchingId: string,
    payload: ReportNarrativeRequest,
    options?: ClientCallOptions,
  ) =>
    apiClient.post<ReportNarrativeResponse>(
      endpoints.astro.matchingNarrative(matchingId),
      payload,
      options,
    ),

  regenerateMatchingNarrative: (
    matchingId: string,
    payload: ReportNarrativeRequest,
    options?: ClientCallOptions,
  ) =>
    apiClient.post<ReportNarrativeResponse>(
      endpoints.astro.regenerateMatchingNarrative(matchingId),
      payload,
      options,
    ),
};
