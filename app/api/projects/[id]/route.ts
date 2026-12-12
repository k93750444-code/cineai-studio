import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  try {
    const { id } = await context.params;
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("projects")
      .select("id,title,prompt,genre,visual_style,language,status,film_plan,created_at,updated_at")
      .eq("id", id)
      .eq("user_id", userId)
      .single();
    if (error) throw error;
    return NextResponse.json({ success: true, project: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not load project.";
    return NextResponse.json({ success: false, error: message }, { status: 404 });
  }
}
