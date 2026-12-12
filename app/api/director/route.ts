import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createFilmPlan } from "@/lib/gemini";

const requestSchema = z.object({
  prompt: z.string().min(10).max(6000),
  genre: z.string().default("Adventure"),
  style: z.string().default("Cinematic realism"),
  language: z.string().default("English"),
  shotCount: z.number().int().min(3).max(24).default(8)
});

export async function POST(request: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  try {
    const body = requestSchema.parse(await request.json());
    const plan = await createFilmPlan(body);
    return NextResponse.json({ success: true, plan });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected error.";
    const status = message.includes("not configured") ? 503 : 400;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
