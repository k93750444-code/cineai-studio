import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ success: false, error: "Fooocus local bridge is available only in local development." }, { status: 404 });
  }

  const baseUrl = (process.env.FOOOCUS_API_URL || "http://127.0.0.1:8888").replace(/\/$/, "");
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(`${baseUrl}/ping`, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) throw new Error(`Fooocus API returned HTTP ${response.status}`);
    const message = (await response.text()).trim();
    return NextResponse.json({ success: true, connected: true, message: message || "Fooocus API is responding.", baseUrl });
  } catch {
    return NextResponse.json({
      success: false,
      connected: false,
      error: "Cannot reach Fooocus-API. Start the local Fooocus-API service on port 8888, then test again.",
      expectedUrl: baseUrl
    }, { status: 503 });
  } finally {
    clearTimeout(timeout);
  }
}
