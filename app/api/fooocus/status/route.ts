import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ success: false, error: "Fooocus local bridge is available only in local development." }, { status: 404 });
  }

  const jobId = request.nextUrl.searchParams.get("job_id");
  if (!jobId || jobId.length > 128) {
    return NextResponse.json({ success: false, error: "A valid job_id is required." }, { status: 400 });
  }

  const baseUrl = (process.env.FOOOCUS_API_URL || "http://127.0.0.1:8888").replace(/\/$/, "");
  try {
    const url = new URL(`${baseUrl}/v1/generation/query-job`);
    url.searchParams.set("job_id", jobId);
    url.searchParams.set("require_step_preview", "false");
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(15000) });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      return NextResponse.json({ success: false, error: data?.error || `Fooocus-API returned HTTP ${response.status}` }, { status: 502 });
    }
    const result = Array.isArray(data.job_result) ? data.job_result[0] : null;
    return NextResponse.json({
      success: true,
      status: data.job_stage || data.job_status || "processing",
      progress: typeof data.job_progress === "number" ? data.job_progress : null,
      image_url: typeof result?.url === "string" ? result.url : null,
      error: data.error || null
    });
  } catch {
    return NextResponse.json({ success: false, error: "Could not query Fooocus-API. Check that it is still running." }, { status: 503 });
  }
}
