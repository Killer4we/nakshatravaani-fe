import { NextResponse } from "next/server";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { listChatSessions } from "@/lib/server/orchestrator-client";
import { getCorrelationId, toBffErrorResponse } from "@/lib/server/route-helpers";

export const maxDuration = 15;

const ROUTE_PATH = "/api/chat/sessions";

export async function GET(request: Request): Promise<Response> {
  const correlationId = getCorrelationId(request);
  try {
    const identity = await authenticateBffRequest(request);
    const sp = new URL(request.url).searchParams;
    const data = await listChatSessions(
      identity,
      {
        limit: sp.get("limit"),
        offset: sp.get("offset"),
        kundali_id: sp.get("kundali_id"),
        matching_id: sp.get("matching_id"),
        owner_uid: sp.get("owner_uid"),
        user_id: sp.get("user_id"),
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
