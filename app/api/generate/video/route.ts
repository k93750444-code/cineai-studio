import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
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
    const supabase = await createClient();
    const { data: jobRecord, error: insertError } = await supabase
      .from("generation_jobs")
      .insert({
        user_id: userId,
        asset_type: "video",
        provider: "fal",
        provider_model: model,
        status: "queued",
        prompt: body.prompt,
        input: { image_url: body.image_url, duration: body.duration }
      })
      .select("id")
      .single();
    if (insertError) throw insertError;

    try {
      const job = await submitFalJob(model, {
        prompt: body.prompt,
        image_url: body.image_url,
        duration: body.duration
      });
      const { error: updateError } = await supabase
        .from("generation_jobs")
        .update({ provider_request_id: job.request_id, status: "processing", updated_at: new Date().toISOString() })
        .eq("id", jobRecord.id)
        .eq("user_id", userId);
      if (updateError) throw updateError;
      return NextResponse.json({ success: true, job_id: jobRecord.id, provider: "fal", model });
    } catch (error) {
      await supabase.from("generation_jobs").update({
        status: "failed",
        error: error instanceof Error ? error.message : "Provider submission failed.",
        updated_at: new Date().toISOString()
      }).eq("id", jobRecord.id).eq("user_id", userId);
      throw error;
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Video generation failed.";
    return NextResponse.json({ success: false, error: message }, { status: message.includes("not configured") ? 503 : 400 });
  }
}
