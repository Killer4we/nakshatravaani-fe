import { NextResponse } from "next/server";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { generateReportNarrative, getReportNarrative } from "@/lib/server/orchestrator-client";
import { getCorrelationId, parseJsonObject, toBffErrorResponse } from "@/lib/server/route-helpers";

export const maxDuration = 60;

interface RouteParams {
  params: Promise<{ reportType: string; recordId: string }>;
}

export async function GET(request: Request, { params }: RouteParams): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { reportType, recordId } = await params;
  const routePath = `/api/astro/reports/${reportType}/${recordId}/narrative`;

  try {
    const identity = await authenticateBffRequest(request);
    const url = new URL(request.url);
    const data = await getReportNarrative(
      identity,
      reportType,
      recordId,
      {
        language: url.searchParams.get("language"),
        style_mode: url.searchParams.get("style_mode"),
      },
      {
        correlationId,
        signal: request.signal,
      },
    );
    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Correlation-Id": correlationId,
      },
    });
  } catch (error) {
    return toBffErrorResponse(error, routePath, correlationId);
  }
}

export async function POST(request: Request, { params }: RouteParams): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { reportType, recordId } = await params;
  const routePath = `/api/astro/reports/${reportType}/${recordId}/narrative`;

  try {
    const identity = await authenticateBffRequest(request);
    const body = await parseJsonObject(request);
    const data = await generateReportNarrative(identity, reportType, recordId, body, {
      correlationId,
      signal: request.signal,
    });
    return NextResponse.json(data, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
        "X-Correlation-Id": correlationId,
      },
    });
  } catch (error) {
    return toBffErrorResponse(error, routePath, correlationId);
  }
}
