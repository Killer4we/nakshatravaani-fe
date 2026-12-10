import { NextResponse } from "next/server";
import { getKundaliHistory } from "@/lib/server/astro-engine-client";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { getCorrelationId, toBffErrorResponse } from "@/lib/server/route-helpers";

export const maxDuration = 15;

interface RouteParams {
  params: Promise<{ kundaliId: string }>;
}

export async function GET(request: Request, { params }: RouteParams): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { kundaliId } = await params;
  const routePath = `/api/astro/kundali/${kundaliId}/history`;
  try {
    const identity = await authenticateBffRequest(request);
    const data = await getKundaliHistory(identity, kundaliId, {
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
