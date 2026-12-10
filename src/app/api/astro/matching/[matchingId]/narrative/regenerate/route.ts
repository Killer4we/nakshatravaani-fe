import { NextResponse } from "next/server";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { regenerateMatchingNarrative } from "@/lib/server/orchestrator-client";
import { getCorrelationId, parseJsonObject, toBffErrorResponse } from "@/lib/server/route-helpers";

export const maxDuration = 60;

interface RouteParams {
  params: Promise<{ matchingId: string }>;
}

export async function POST(request: Request, { params }: RouteParams): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { matchingId } = await params;
  const routePath = `/api/astro/matching/${matchingId}/narrative/regenerate`;

  try {
    const identity = await authenticateBffRequest(request);
    const body = await parseJsonObject(request);
    const data = await regenerateMatchingNarrative(identity, matchingId, body, {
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
