import { NextResponse } from "next/server";
import { generateKundali, listKundalis } from "@/lib/server/astro-engine-client";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import {
  getCorrelationId,
  parseJsonObject,
  toBffErrorResponse,
} from "@/lib/server/route-helpers";

export const maxDuration = 30;

const ROUTE_PATH = "/api/astro/kundali";

export async function GET(request: Request): Promise<Response> {
  const correlationId = getCorrelationId(request);
  try {
    const identity = await authenticateBffRequest(request);
    const url = new URL(request.url);
    const data = await listKundalis(
      identity,
      {
        limit: url.searchParams.get("limit") ?? undefined,
        offset: url.searchParams.get("offset") ?? undefined,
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
    return toBffErrorResponse(error, ROUTE_PATH, correlationId);
  }
}

export async function POST(request: Request): Promise<Response> {
  const correlationId = getCorrelationId(request);
  try {
    const identity = await authenticateBffRequest(request);
    const body = await parseJsonObject(request);
    const data = await generateKundali(identity, body, {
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
    return toBffErrorResponse(error, ROUTE_PATH, correlationId);
  }
}
