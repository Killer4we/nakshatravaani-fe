import { NextResponse } from "next/server";
import { generateAnalysis } from "@/lib/server/astro-engine-client";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import {
  getCorrelationId,
  parseJsonObject,
  toBffErrorResponse,
} from "@/lib/server/route-helpers";

export const maxDuration = 30;

export async function POST(
  request: Request,
  { params }: { params: Promise<{ kind: string }> },
): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { kind } = await params;
  const routePath = `/api/astro/analysis/${kind}`;
  try {
    const identity = await authenticateBffRequest(request);
    const body = await parseJsonObject(request);
    const data = await generateAnalysis(identity, kind, body, {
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
