import { getAuthenticatedUserId } from "@/lib/supabase/auth";
import { NextRequest, NextResponse } from "next/server";

export async function POST(_req: NextRequest) {
  const userId = await getAuthenticatedUserId();
  if (!userId) return NextResponse.json({ success: false, error: "Sign in is required." }, { status: 401 });
  return NextResponse.json({
    success: false,
    error: "Audio generation adapter is not enabled yet. Configure a licensed TTS or audio provider before enabling this feature."
  }, { status: 501 });
}
