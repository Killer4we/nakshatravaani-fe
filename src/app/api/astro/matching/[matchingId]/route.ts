import { NextResponse } from "next/server";
import { getSavedMatchingReport } from "@/lib/server/astro-engine-client";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { getCorrelationId, toBffErrorResponse } from "@/lib/server/route-helpers";

export const maxDuration = 15;

interface RouteParams {
  params: Promise<{ matchingId: string }>;
}

export async function GET(request: Request, { params }: RouteParams): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { matchingId } = await params;
  const routePath = `/api/astro/matching/${matchingId}`;

  try {
    const identity = await authenticateBffRequest(request);
    const data = await getSavedMatchingReport(identity, matchingId, {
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
