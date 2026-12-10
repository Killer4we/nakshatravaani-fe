import { BFF_API_PREFIX } from "./config";
import type {
  AstroAnalysisKind,
  AstroDomainReportType,
  DivisionalChartCode,
  OrchestratorReportType,
} from "./types";

/**
 * Centralized same-origin Next.js BFF endpoint paths.
 * Browser code must only ever invoke these paths — never direct :8001/:8002 URLs.
 */
export const endpoints = {
  auth: {
    session: `${BFF_API_PREFIX}/auth/session`,
  },
  chat: {
    startSession: `${BFF_API_PREFIX}/chat/session/start`,
    sessions: `${BFF_API_PREFIX}/chat/sessions`,
    sessionDetail: (sessionId: string) =>
      `${BFF_API_PREFIX}/chat/sessions/${encodeURIComponent(sessionId)}`,
    message: `${BFF_API_PREFIX}/chat/message`,
    stream: `${BFF_API_PREFIX}/chat/message/stream`,
  },
  orchestratorReports: {
    byType: (reportType: OrchestratorReportType) =>
      `${BFF_API_PREFIX}/reports/${encodeURIComponent(reportType)}`,
  },
  astro: {
    kundali: `${BFF_API_PREFIX}/astro/kundali`,
    kundaliHistory: (kundaliId: string) =>
      `${BFF_API_PREFIX}/astro/kundali/${encodeURIComponent(kundaliId)}/history`,
    divisional: (chart: DivisionalChartCode) =>
      `${BFF_API_PREFIX}/astro/divisional/${encodeURIComponent(chart)}`,
    domainReport: (reportType: AstroDomainReportType) =>
      `${BFF_API_PREFIX}/astro/reports/${encodeURIComponent(reportType)}`,
    savedDomainReport: (reportType: AstroDomainReportType, recordId: string) =>
      `${BFF_API_PREFIX}/astro/reports/${encodeURIComponent(reportType)}/${encodeURIComponent(recordId)}`,
    savedDomainReportPdf: (reportType: AstroDomainReportType, recordId: string) =>
      `${BFF_API_PREFIX}/astro/reports/${encodeURIComponent(reportType)}/${encodeURIComponent(recordId)}/pdf`,
    reportNarrative: (reportType: AstroDomainReportType, recordId: string) =>
      `${BFF_API_PREFIX}/astro/reports/${encodeURIComponent(reportType)}/${encodeURIComponent(recordId)}/narrative`,
    regenerateReportNarrative: (reportType: AstroDomainReportType, recordId: string) =>
      `${BFF_API_PREFIX}/astro/reports/${encodeURIComponent(reportType)}/${encodeURIComponent(recordId)}/narrative/regenerate`,
    matching: `${BFF_API_PREFIX}/astro/matching`,
    savedMatching: (matchingId: string) =>
      `${BFF_API_PREFIX}/astro/matching/${encodeURIComponent(matchingId)}`,
    matchingNarrative: (matchingId: string) =>
      `${BFF_API_PREFIX}/astro/matching/${encodeURIComponent(matchingId)}/narrative`,
    regenerateMatchingNarrative: (matchingId: string) =>
      `${BFF_API_PREFIX}/astro/matching/${encodeURIComponent(matchingId)}/narrative/regenerate`,
    analysis: (kind: AstroAnalysisKind) =>
      `${BFF_API_PREFIX}/astro/analysis/${encodeURIComponent(kind)}`,
    chartImage: `${BFF_API_PREFIX}/astro/chart-image`,
    fullReportPdf: `${BFF_API_PREFIX}/astro/full-report-pdf`,
  },
} as const;
