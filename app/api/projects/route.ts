import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const projectSchema = z.object({
  title: z.string().min(1).max(160),
  prompt: z.string().max(6000).optional().default(""),
  genre: z.string().max(80).optional().default("Adventure"),
  visual_style: z.string().max(100).optional().default("Cinematic realism"),
  language: z.string().max(40).optional().default("English"),
  film_plan: z.record(z.string(), z.unknown())
});

export async function GET() {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .select("id,title,genre,visual_style,language,status,created_at,updated_at")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(50);
    if (error) throw error;
    return NextResponse.json({ success: true, projects: data ?? [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load projects.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  try {
    const body = projectSchema.parse(await request.json());
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .insert({
        user_id: userId,
        title: body.title,
        prompt: body.prompt,
        genre: body.genre,
        visual_style: body.visual_style,
        language: body.language,
        status: "planning",
        film_plan: body.film_plan
      })
      .select("id,title,status,created_at")
      .single();
    if (error) throw error;
    return NextResponse.json({ success: true, project: data }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not save project.";
    const status = message.includes("Supabase") ? 503 : 400;
    return NextResponse.json({ success: false, error: message }, { status });
  }
}
