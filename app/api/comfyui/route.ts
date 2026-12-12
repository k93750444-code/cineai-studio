import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  action: z.enum(["queue", "status"]),
  prompt: z.string().min(1).max(4000).optional(),
  workflow: z.record(z.string(), z.unknown()).optional(),
  prompt_id: z.string().uuid().optional()
});

function localOnly() {
  // This proxy is intentionally limited to local development. A Vercel server
  // cannot reach the ComfyUI instance running on a user's own computer.
  return process.env.NODE_ENV !== "production";
}

function comfyUrl() {
  const value = process.env.COMFYUI_URL || "http://127.0.0.1:8188";
  const url = new URL(value);
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("COMFYUI_URL must use HTTP or HTTPS.");
  return url.toString().replace(/\/$/, "");
}

function replacePrompt(value: unknown, prompt: string): unknown {
  if (typeof value === "string") return value.split("__CINEAI_PROMPT__").join(prompt);
  if (Array.isArray(value)) return value.map(item => replacePrompt(item, prompt));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replacePrompt(item, prompt)]));
  }
  return value;
}

export async function GET() {
  if (!localOnly()) return NextResponse.json({ success: false, error: "Local ComfyUI mode is available when CineAI is running on your computer, not on the hosted website." }, { status: 404 });
  try {
    const response = await fetch(`${comfyUrl()}/system_stats`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`ComfyUI returned HTTP ${response.status}.`);
    const data = await response.json();
    return NextResponse.json({ success: true, connected: true, system: data });
  } catch (error) {
    return NextResponse.json({ success: false, connected: false, error: error instanceof Error ? error.message : "Could not reach ComfyUI." }, { status: 503 });
  }
}

export async function POST(req: NextRequest) {
  if (!localOnly()) return NextResponse.json({ success: false, error: "Local ComfyUI mode is available when CineAI is running on your computer, not on the hosted website." }, { status: 404 });
  try {
    const body = bodySchema.parse(await req.json());
    if (body.action === "queue") {
      if (!body.prompt || !body.workflow) return NextResponse.json({ success: false, error: "A prompt and API-format workflow are required." }, { status: 400 });
      const workflow = replacePrompt(body.workflow, body.prompt);
      const response = await fetch(`${comfyUrl()}/prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: workflow }),
        signal: AbortSignal.timeout(15000)
      });
      const data = await response.json();
      if (!response.ok || !data.prompt_id) {
        return NextResponse.json({ success: false, error: data.error?.message || data.error || "ComfyUI rejected the workflow.", details: data }, { status: 502 });
      }
      return NextResponse.json({ success: true, prompt_id: data.prompt_id, number: data.number });
    }
    if (!body.prompt_id) return NextResponse.json({ success: false, error: "prompt_id is required." }, { status: 400 });
    const response = await fetch(`${comfyUrl()}/history/${encodeURIComponent(body.prompt_id)}`, { cache: "no-store", signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error(`ComfyUI history returned HTTP ${response.status}.`);
    const history = await response.json();
    const item = history[body.prompt_id];
    return NextResponse.json({ success: true, completed: Boolean(item), history: item || null });
  } catch (error) {
    const message = error instanceof Error ? error.message : "ComfyUI request failed.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
