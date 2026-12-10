import { NextResponse } from "next/server";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { getChatSession, updateChatSession } from "@/lib/server/orchestrator-client";
import {
  getCorrelationId,
  parseJsonObject,
  toBffErrorResponse,
} from "@/lib/server/route-helpers";

export const maxDuration = 15;

interface RouteParams {
  params: Promise<{ sessionId: string }>;
}

export async function GET(request: Request, { params }: RouteParams): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { sessionId } = await params;
  const routePath = `/api/chat/sessions/${sessionId}`;

  try {
    const identity = await authenticateBffRequest(request);
    const sp = new URL(request.url).searchParams;
    const data = await getChatSession(
      identity,
      sessionId,
      {
        limit: sp.get("limit"),
        offset: sp.get("offset"),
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
    return toBffErrorResponse(error, routePath, correlationId);
  }
}

export async function PATCH(request: Request, { params }: RouteParams): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { sessionId } = await params;
  const routePath = `/api/chat/sessions/${sessionId}`;

  try {
    const identity = await authenticateBffRequest(request);
    const body = await parseJsonObject(request);
    const data = await updateChatSession(identity, sessionId, body, {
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
