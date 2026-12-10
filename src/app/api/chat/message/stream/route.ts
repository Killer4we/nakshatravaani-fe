import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { streamChatMessage } from "@/lib/server/orchestrator-client";
import {
  getCorrelationId,
  parseJsonObject,
  toBffErrorResponse,
} from "@/lib/server/route-helpers";

export const maxDuration = 60;

const ROUTE_PATH = "/api/chat/message/stream";

export async function POST(request: Request): Promise<Response> {
  const correlationId = getCorrelationId(request);
  try {
    const identity = await authenticateBffRequest(request);
    const body = await parseJsonObject(request);
    return await streamChatMessage(identity, body, {
      correlationId,
      signal: request.signal,
    });
  } catch (error) {
    return toBffErrorResponse(error, ROUTE_PATH, correlationId);
  }
}
