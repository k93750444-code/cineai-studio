import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { submitFalJob } from "@/lib/fal";

const schema = z.object({
  prompt: z.string().min(5).max(4000),
  image_url: z.string().url(),
  duration: z.enum(["5", "10"]).default("5")
});

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  try {
    const body = schema.parse(await req.json());
    const model = process.env.FAL_VIDEO_MODEL || "fal-ai/kling-video/v2.5-turbo/pro/image-to-video";
    const job = await submitFalJob(model, {
      prompt: body.prompt,
      image_url: body.image_url,
      duration: body.duration
    });
    return NextResponse.json({ success: true, provider: "fal", model, ...job });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Video generation failed.";
    return NextResponse.json({ success: false, error: message }, { status: message.includes("not configured") ? 503 : 400 });
  }
}
