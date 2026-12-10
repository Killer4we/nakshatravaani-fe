import { NextResponse } from "next/server";
import { getSavedDomainReportPdf } from "@/lib/server/astro-engine-client";
import { authenticateBffRequest } from "@/lib/server/bff-auth";
import { getCorrelationId, toBffErrorResponse } from "@/lib/server/route-helpers";

export const maxDuration = 60;

interface RouteParams {
  params: Promise<{ reportType: string; recordId: string }>;
}

export async function GET(request: Request, { params }: RouteParams): Promise<Response> {
  const correlationId = getCorrelationId(request);
  const { reportType, recordId } = await params;
  const routePath = `/api/astro/reports/${reportType}/${recordId}/pdf`;

  try {
    const identity = await authenticateBffRequest(request);
    const upstreamResponse = await getSavedDomainReportPdf(identity, reportType, recordId, {
      correlationId,
      signal: request.signal,
    });
    const bytes = await upstreamResponse.arrayBuffer();
    if (bytes.byteLength === 0) {
      return NextResponse.json(
        {
          error: {
            code: "EMPTY_PDF_RESPONSE",
            message: "PDF generation returned an empty file.",
            correlationId,
          },
        },
        {
          status: 502,
          headers: {
            "Cache-Control": "no-store",
            "X-Correlation-Id": correlationId,
          },
        },
      );
    }

    const headers = new Headers(upstreamResponse.headers);
    headers.set("Content-Length", String(bytes.byteLength));
    return new Response(bytes, {
      status: upstreamResponse.status,
      headers,
    });
  } catch (error) {
    return toBffErrorResponse(error, routePath, correlationId);
  }
}
