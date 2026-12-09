import { apiClient, type RequestOptions } from "./client";
import { endpoints } from "./endpoints";
import type {
  AstroAnalysisKind,
  AstroAnalysisResponse,
  AstroDomainReportType,
  ChartImageInput,
  ChatMessageRequest,
  ChatMessageResponse,
  ChatStreamEvent,
  DivisionalChartCode,
  DivisionalChartInput,
  DivisionalChartResponse,
  DomainReportResponse,
  FullReportPdfInput,
  KundaliInput,
  KundaliResponse,
  MatchingInput,
  MatchingReportResponse,
  OrchestratorReportRequest,
  OrchestratorReportResponse,
  OrchestratorReportType,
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
};
