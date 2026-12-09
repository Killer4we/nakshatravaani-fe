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
    message: `${BFF_API_PREFIX}/chat/message`,
    stream: `${BFF_API_PREFIX}/chat/message/stream`,
  },
  orchestratorReports: {
    byType: (reportType: OrchestratorReportType) =>
      `${BFF_API_PREFIX}/reports/${encodeURIComponent(reportType)}`,
  },
  astro: {
    kundali: `${BFF_API_PREFIX}/astro/kundali`,
    divisional: (chart: DivisionalChartCode) =>
      `${BFF_API_PREFIX}/astro/divisional/${encodeURIComponent(chart)}`,
    domainReport: (reportType: AstroDomainReportType) =>
      `${BFF_API_PREFIX}/astro/reports/${encodeURIComponent(reportType)}`,
    matching: `${BFF_API_PREFIX}/astro/matching`,
    analysis: (kind: AstroAnalysisKind) =>
      `${BFF_API_PREFIX}/astro/analysis/${encodeURIComponent(kind)}`,
    chartImage: `${BFF_API_PREFIX}/astro/chart-image`,
    fullReportPdf: `${BFF_API_PREFIX}/astro/full-report-pdf`,
  },
} as const;
