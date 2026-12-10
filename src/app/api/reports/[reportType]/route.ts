import { NextResponse } from "next/server";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { generateOrchestratorReport } from "@/lib/server/orchestrator-client";
import {
  getCorrelationId,
  parseOptionalJsonObject,
  toBffErrorResponse,
} from "@/lib/server/route-helpers";

export const maxDuration = 60;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ reportType: string }> },
): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { reportType } = await params;
  const routePath = `/api/reports/${reportType}`;
  try {
    const identity = await authenticateBffRequest(request);
    const body = await parseOptionalJsonObject(request);
    const data = await generateOrchestratorReport(
      identity,
      reportType,
      {
        correlationId,
        signal: request.signal,
      },
      body,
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
