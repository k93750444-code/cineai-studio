import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getFalStatus, getFalResult } from "@/lib/fal";

const schema = z.object({ model: z.string().min(1), request_id: z.string().min(1) });

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  try {
    const { model, request_id } = schema.parse(await req.json());
    const allowedModels = [process.env.FAL_IMAGE_MODEL, process.env.FAL_VIDEO_MODEL].filter(Boolean);
    if (!allowedModels.includes(model)) {
      return NextResponse.json({ success: false, error: "Unknown generation model." }, { status: 400 });
    }
    const status = await getFalStatus(model, request_id);
    if (status.status === "COMPLETED") {
      const result = await getFalResult(model, request_id);
      return NextResponse.json({ success: true, status: "completed", result });
    }
    if (status.status === "FAILED") return NextResponse.json({ success: true, status: "failed", error: status.error || "Provider job failed." });
    return NextResponse.json({ success: true, status: String(status.status || "IN_QUEUE").toLowerCase() });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not check generation status.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
