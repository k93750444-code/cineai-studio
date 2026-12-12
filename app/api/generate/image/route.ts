import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { submitFalJob } from "@/lib/fal";

const schema = z.object({
  prompt: z.string().min(5).max(4000),
  image_size: z.enum(["square", "landscape_16_9", "portrait_9_16"]).default("landscape_16_9")
});

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  try {
    const body = schema.parse(await req.json());
    const model = process.env.FAL_IMAGE_MODEL || "fal-ai/flux/dev";
    const job = await submitFalJob(model, { prompt: body.prompt, image_size: body.image_size });
    return NextResponse.json({ success: true, provider: "fal", model, ...job });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Image generation failed.";
    return NextResponse.json({ success: false, error: message }, { status: message.includes("not configured") ? 503 : 400 });
  }
}
