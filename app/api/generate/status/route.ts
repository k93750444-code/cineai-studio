import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getFalStatus, getFalResult } from "@/lib/fal";

const schema = z.object({ job_id: z.string().uuid() });

export async function POST(req: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  try {
    const { job_id } = schema.parse(await req.json());
    const supabase = await createClient();
    const { data: job, error: lookupError } = await supabase
      .from("generation_jobs")
      .select("id,user_id,provider,provider_model,provider_request_id,status,output,error")
      .eq("id", job_id)
      .eq("user_id", userId)
      .single();
    if (lookupError || !job) return NextResponse.json({ success: false, error: "Generation job not found." }, { status: 404 });
    if (job.status === "completed" || job.status === "failed") {
      return NextResponse.json({ success: true, status: job.status, result: job.output, error: job.error });
    }
    if (job.provider !== "fal" || !job.provider_request_id) {
      return NextResponse.json({ success: true, status: job.status });
    }
    const allowedModels = [process.env.FAL_IMAGE_MODEL || "fal-ai/flux/dev", process.env.FAL_VIDEO_MODEL || "fal-ai/kling-video/v2.5-turbo/pro/image-to-video"];
    if (!allowedModels.includes(job.provider_model)) {
      return NextResponse.json({ success: false, error: "Unknown generation model." }, { status: 400 });
    }

    const status = await getFalStatus(job.provider_model, job.provider_request_id);
    if (status.status === "COMPLETED") {
      const result = await getFalResult(job.provider_model, job.provider_request_id);
      const { error: updateError } = await supabase.from("generation_jobs").update({
        status: "completed",
        output: result,
        updated_at: new Date().toISOString()
      }).eq("id", job.id).eq("user_id", userId);
      if (updateError) throw updateError;
      return NextResponse.json({ success: true, status: "completed", result });
    }
    if (status.status === "FAILED") {
      const message = status.error || "Provider job failed.";
      await supabase.from("generation_jobs").update({
        status: "failed",
        error: message,
        updated_at: new Date().toISOString()
      }).eq("id", job.id).eq("user_id", userId);
      return NextResponse.json({ success: true, status: "failed", error: message });
    }
    return NextResponse.json({ success: true, status: String(status.status || "IN_QUEUE").toLowerCase() });
  } catch (e) {
    const message = e instanceof Error ? e.message : "Could not check generation status.";
    return NextResponse.json({ success: false, error: message }, { status: 400 });
  }
}
