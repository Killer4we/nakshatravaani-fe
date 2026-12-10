import { generateChartImage } from "@/lib/server/astro-engine-client";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import {
  getCorrelationId,
  parseJsonObject,
  toBffErrorResponse,
} from "@/lib/server/route-helpers";

export const maxDuration = 30;

const ROUTE_PATH = "/api/astro/chart-image";

export async function POST(request: Request): Promise<Response> {
  const correlationId = getCorrelationId(request);
  try {
    const identity = await authenticateBffRequest(request);
    const body = await parseJsonObject(request);
    return await generateChartImage(identity, body, {
      correlationId,
      signal: request.signal,
    });
  } catch (error) {
    return toBffErrorResponse(error, ROUTE_PATH, correlationId);
  }
}
