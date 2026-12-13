import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const maxDuration = 300;

const bodySchema = z.object({
  prompt: z.string().trim().min(5).max(2000)
});

export async function POST(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ success: false, error: "Fooocus local generation is available only when CineAI Studio is running on the same PC as Fooocus-API." }, { status: 404 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: "Enter an image prompt between 5 and 2000 characters." }, { status: 400 });
  }

  const baseUrl = (process.env.FOOOCUS_API_URL || "http://127.0.0.1:8888").replace(/\/$/, "");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 300000);

  try {
    const response = await fetch(`${baseUrl}/v1/generation/text-to-image`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: parsed.data.prompt,
        performance_selection: "Speed",
        image_number: 1,
        async_process: true,
        require_base64: false
      }),
      signal: controller.signal,
      cache: "no-store"
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || !data) {
      return NextResponse.json({ success: false, error: data?.error || `Fooocus-API returned HTTP ${response.status}` }, { status: 502 });
    }
    if (!data.job_id) {
      return NextResponse.json({ success: false, error: data?.error || "Fooocus-API did not return a job ID.", details: data }, { status: 502 });
    }
    return NextResponse.json({ success: true, job_id: String(data.job_id), status: data.job_status || "queued" });
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "Fooocus-API timed out while accepting the request."
      : "Could not reach Fooocus-API. Check that the local API server is running.";
    return NextResponse.json({ success: false, error: message }, { status: 503 });
  } finally {
    clearTimeout(timeout);
  }
}
